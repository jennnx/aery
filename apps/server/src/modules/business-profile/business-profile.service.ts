import { safe } from '$/core/safe';
import type { PrismaClient } from '$/generated/prisma/client';
import type { BusinessProfile } from '$/generated/prisma/client';
import type { Logger } from 'pino';
import { businessCategories } from './business-profile.constants';
import type {
  BusinessProfileResponse,
  CreateBusinessProfileRequest,
  UpdateBusinessProfileRequest,
  ValidateUrlResponse,
} from './business-profile.schemas';
import type { Redis } from 'ioredis';
import { ActiveProfileService } from './active-profile.service';
import { ForbiddenError, NotFoundError } from '$/core/errors';
import type { User } from '$/generated/prisma/client';
import { createQueue } from '$/core/queue';
import type { JobState, Queue } from 'bullmq';
import type ProfileBusinessJob from './jobs/profile-business.job';

// ---------- Profiling Status Types ----------
export type ProfilingStatus = JobState | 'unknown';

export type ProfilingStatusResponse = {
  status: ProfilingStatus;
  progress: number | null;
};

export class BusinessProfileService {
  /**
   * Redis key helper for the profiling job ID of a business profile.
   * Centralising this string template avoids typos across the codebase.
   */
  static profilingJobRedisKey(businessProfileId: string) {
    return `businessProfile:${businessProfileId}:profilingJobId`;
  }

  private activeProfileService: ActiveProfileService;
  constructor(
    private prisma: PrismaClient,
    private logger: Logger,
    private redis: Redis
  ) {
    this.activeProfileService = new ActiveProfileService(redis, logger);
  }

  static async verifyUrl(url: string): Promise<ValidateUrlResponse> {
    const [ok, response] = await safe(fetch(url, { method: 'HEAD' }));

    if (!ok) {
      return {
        valid: false,
        error: response.message,
      };
    }

    if (response.status >= 400) {
      return {
        valid: false,
        error: `HTTP Status ${response.status}`,
      };
    }

    return { valid: true };
  }

  private enrich(
    profile: BusinessProfile | null
  ): BusinessProfileResponse | null {
    if (!profile) {
      return null;
    }

    const category = businessCategories.find(c => c.slug === profile.category);
    return {
      ...profile,
      categoryName: category?.name,
    };
  }

  private enrichAll(profiles: BusinessProfile[]): BusinessProfileResponse[] {
    return profiles.map(p => this.enrich(p) as BusinessProfileResponse);
  }

  async findAll(userId: string): Promise<BusinessProfileResponse[]> {
    this.logger.debug({ userId }, 'Fetching all business-profiles');
    const profiles = await this.prisma.businessProfile.findMany({
      where: { userId },
    });
    return this.enrichAll(profiles);
  }

  async findAllIdAndNames(
    userId: string
  ): Promise<{ id: string; name: string }[]> {
    const profiles = await this.prisma.businessProfile.findMany({
      where: { userId },
      select: { id: true, name: true },
    });
    return profiles;
  }

  async findById(
    userId: string,
    id: string
  ): Promise<BusinessProfileResponse | null> {
    this.logger.debug({ userId, id }, 'Fetching business-profile by id');
    const profile = await this.prisma.businessProfile.findUnique({
      where: { id, userId },
    });
    return this.enrich(profile);
  }

  async create(
    userId: string,
    data: CreateBusinessProfileRequest
  ): Promise<BusinessProfileResponse> {
    this.logger.debug({ userId, data }, 'Creating business-profile');
    const item = await this.prisma.businessProfile.create({
      data: { ...data, userId },
    });
    this.logger.info({ userId, id: item.id }, 'BusinessProfile created');
    return this.enrich(item) as BusinessProfileResponse;
  }

  async update(
    userId: string,
    id: string,
    data: UpdateBusinessProfileRequest
  ): Promise<BusinessProfileResponse | null> {
    this.logger.debug({ userId, id, data }, 'Updating business-profile');
    const [ok, result] = await safe(
      this.prisma.businessProfile.update({
        where: { id, userId },
        data,
      })
    );

    if (!ok) {
      this.logger.error(
        {
          err: result,
          id,
          data,
        },
        'Failed to update business profile in database.'
      );
      return null;
    }

    return this.enrich(result);
  }

  async unsafe_updateWithoutUserIdCheck(
    id: string,
    data: UpdateBusinessProfileRequest
  ): Promise<BusinessProfileResponse | null> {
    const [ok, result] = await safe(
      this.prisma.businessProfile.update({
        where: { id },
        data: data,
      })
    );

    if (!ok) {
      this.logger.error(
        { err: result, id, data },
        'Failed to update business profile in database.'
      );
      return null;
    }

    return this.enrich(result);
  }

  async delete(userId: string, id: string): Promise<void> {
    this.logger.debug({ userId, id }, 'Deleting business-profile');
    await this.prisma.businessProfile.delete({
      where: { id, userId },
    });
  }

  async setActive(
    sessionId: string,
    userId: string,
    profileId: string
  ): Promise<void> {
    this.logger.debug(
      { sessionId, userId, profileId },
      'Setting active business profile'
    );
    const profile = await this.prisma.businessProfile.findUnique({
      where: { id: profileId },
    });

    if (!profile || profile.userId !== userId) {
      throw new ForbiddenError(
        'User does not have permission to set this active profile'
      );
    }

    await this.activeProfileService.set(sessionId, profileId);
  }

  async clearActive(sessionId: string): Promise<void> {
    await this.activeProfileService.clear(sessionId);
  }

  async findOrCreateForUser(user: User): Promise<BusinessProfileResponse> {
    this.logger.debug(
      { userId: user.id },
      'Finding or creating business profile'
    );
    const existing = await this.prisma.businessProfile.findFirst({
      where: { userId: user.id },
    });

    if (existing) {
      return this.enrich(existing) as BusinessProfileResponse;
    }

    return this.create(user.id, {
      name: `${user.firstName || user.email}'s Business Profile`,
    });
  }

  /**
   * Returns the current profiling status (and progress %) for a business profile.
   * This is used by the polling endpoint on the client.
   *
   * Logic:
   * 1. If the profile is already completed → { status: 'completed', progress: 100 }.
   * 2. Otherwise check Redis for the BullMQ job ID.
   *    • No key    → { status: 'not_started' } (job not yet dispatched).
   *    • Key found → fetch job from the 'profile-business' queue, return its Bull state & progress.
   */
  async getProfilingStatus(
    userId: string,
    businessProfileId: string
  ): Promise<ProfilingStatusResponse> {
    // Fetch minimal fields to validate ownership and completion state
    const profile = await this.prisma.businessProfile.findUnique({
      where: { id: businessProfileId, userId },
      select: { id: true, isProfilingComplete: true },
    });

    if (!profile) {
      throw new ForbiddenError('Business profile not found');
    }

    if (profile.isProfilingComplete) {
      return { status: 'completed', progress: 100 } as const;
    }

    const redisKey =
      BusinessProfileService.profilingJobRedisKey(businessProfileId);
    const jobId = await this.redis.get(redisKey);

    if (!jobId) {
      throw new NotFoundError('Profiling job ID not found in Redis');
    }

    // Look up the job in the BullMQ queue
    const queue: Queue<ProfileBusinessJob> = createQueue(
      'profile-business',
      this.redis
    );

    const job = await queue.getJob(jobId);

    if (!job) {
      this.logger.warn(
        { jobId },
        'Profiling job not found in queue, but job ID exists in Redis'
      );
      throw new NotFoundError('Profiling job not found in queue');
    }

    const state = await job.getState();
    const progress = typeof job.progress === 'number' ? job.progress : null;

    return { status: state, progress } as const;
  }
}
