import { ForbiddenError, NotFoundError } from '$/core/infrastructure/errors';
import { safe } from '$/core/infrastructure/safe';
import { createQueue } from '$/core/jobs/queue';
import type { PrismaClient } from '$/generated/prisma/client';
import type { BusinessProfile } from '$/generated/prisma/client';
import type { User } from '$/generated/prisma/client';
import type { JobState, Queue } from 'bullmq';
import type { Redis } from 'ioredis';
import type { Logger } from 'pino';
import { ActiveProfileService } from './active-profile.service';
import type { AIBusinessProfilingService } from './ai-business-profiling.service';
import { businessCategories } from './business-profile.constants';
import type {
  BusinessProfileResponse,
  CreateBusinessProfileRequest,
  UpdateBusinessProfileRequest,
  ValidateUrlResponse,
} from './business-profile.schemas';
import { BusinessProfileSummarySchema } from './business-profile.schemas';
import type ProfileBusinessJob from './jobs/profile-business.job';

// ---------- Profiling Status Types ----------
export type ProfilingStatus = JobState | 'unknown';

export type ProfilingStatusResponse = {
  status: ProfilingStatus;
  progress: number | null;
  profile?: BusinessProfileResponse | null;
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

    // Parse summary from JSON if it exists
    let summary = undefined;
    if (profile.summary) {
      try {
        // Validate the summary matches our schema
        const parsed = BusinessProfileSummarySchema.safeParse(profile.summary);
        summary = parsed.success ? parsed.data : undefined;
      } catch (error) {
        this.logger.warn(
          { profileId: profile.id, error },
          'Failed to parse business profile summary'
        );
      }
    }

    return {
      ...profile,
      categoryName: category?.name,
      summary,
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
      data: {
        ...data,
        summary: data.summary ?? {},
        userId,
      },
    });
    this.logger.info({ userId, id: item.id }, 'BusinessProfile created');
    return this.enrich(item) as BusinessProfileResponse;
  }

  async update(
    userId: string,
    id: string,
    data: UpdateBusinessProfileRequest,
    aiProfilingService?: AIBusinessProfilingService
  ): Promise<BusinessProfileResponse | null> {
    this.logger.debug({ userId, id, data }, 'Updating business-profile');

    // First get the current profile to check for changes
    const currentProfile = await this.prisma.businessProfile.findUnique({
      where: { id, userId },
    });

    if (!currentProfile) {
      return null;
    }

    // Check if any summary-triggering fields have changed
    const shouldRegenerate = this.shouldRegenerateSummary(currentProfile, data);

    // Update the profile first
    const [ok, result] = await safe(
      this.prisma.businessProfile.update({
        where: { id, userId },
        data: {
          ...data,
          summary: data.summary ?? {},
        },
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

    // If changes warrant summary regeneration and we have an AI service
    if (shouldRegenerate && currentProfile.summary && aiProfilingService) {
      this.logger.info(
        { profileId: id, triggeredBy: Object.keys(data) },
        'Regenerating summary due to profile changes'
      );

      const updatedProfile = this.enrich(result);
      if (!updatedProfile) {
        // Should not happen, but for type safety
        return this.enrich(result);
      }

      // Generate new summary with updated data (asynchronously, fire and forget)
      safe(
        this.regenerateAndSaveSummary(
          userId,
          id,
          updatedProfile,
          aiProfilingService
        )
      );
    }

    return this.enrich(result);
  }

  /**
   * Helper method to regenerate and save summary asynchronously.
   * This is designed to be "fire-and-forget" from the client's perspective.
   */
  private async regenerateAndSaveSummary(
    userId: string,
    id: string,
    profileData: BusinessProfileResponse,
    aiProfilingService: AIBusinessProfilingService
  ): Promise<void> {
    const [summaryOk, summary] = await safe(
      aiProfilingService.generateSummary({
        name: profileData.name,
        businessOverview: profileData.businessOverview,
        category: profileData.category,
        idealCustomerProfile: profileData.idealCustomerProfile,
        productAndPricingSummary: profileData.productAndPricingSummary,
        brandVoiceTone: profileData.brandVoiceTone,
      })
    );

    if (summaryOk) {
      const [updateOk] = await safe(
        this.prisma.businessProfile.update({
          where: { id, userId },
          data: { summary },
        })
      );
      if (updateOk) {
        this.logger.info({ profileId: id }, 'Successfully regenerated summary');
      } else {
        this.logger.warn(
          { profileId: id },
          'Failed to save regenerated summary'
        );
      }
    } else {
      this.logger.warn(
        { profileId: id, error: summary },
        'Failed to regenerate summary'
      );
    }
  }

  async unsafe_updateWithoutUserIdCheck(
    id: string,
    data: UpdateBusinessProfileRequest
  ): Promise<BusinessProfileResponse | null> {
    const [ok, result] = await safe(
      this.prisma.businessProfile.update({
        where: { id },
        data: {
          ...data,
          summary: data.summary ?? {},
        },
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

  async delete(userId: string, id: string, sessionId: string): Promise<void> {
    this.logger.debug({ userId, id, sessionId }, 'Deleting business-profile');

    const activeProfileId = await this.activeProfileService.get(sessionId);
    if (activeProfileId === id) {
      await this.activeProfileService.clear(sessionId);
    }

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
      const fullProfile = await this.findById(userId, businessProfileId);
      return { status: 'completed', progress: 100, profile: fullProfile };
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

  /**
   * Determines if summary should be regenerated based on field changes
   */
  private shouldRegenerateSummary(
    currentProfile: {
      name: string;
      businessOverview: string | null;
      category: string | null;
      idealCustomerProfile: string[];
      productAndPricingSummary: string | null;
      brandVoiceTone: string | null;
    },
    updateData: UpdateBusinessProfileRequest
  ): boolean {
    // Fields that always trigger regeneration
    const alwaysTriggerFields = [
      'businessOverview',
      'category',
      'idealCustomerProfile',
      'productAndPricingSummary',
      'brandVoiceTone',
    ] as const;

    // Check if any always-trigger fields have changed
    for (const field of alwaysTriggerFields) {
      if (field in updateData && updateData[field] !== currentProfile[field]) {
        this.logger.debug(
          {
            field,
            oldValue: currentProfile[field],
            newValue: updateData[field],
          },
          'Summary regeneration triggered by field change'
        );
        return true;
      }
    }

    // Special handling for name changes (only if significantly different)
    if (
      'name' in updateData &&
      updateData.name &&
      typeof updateData.name === 'string' &&
      updateData.name !== currentProfile.name
    ) {
      const isSignificantNameChange = this.isSignificantNameChange(
        currentProfile.name,
        updateData.name
      );

      if (isSignificantNameChange) {
        this.logger.debug(
          { oldName: currentProfile.name, newName: updateData.name },
          'Summary regeneration triggered by significant name change'
        );
        return true;
      }
    }

    return false;
  }

  /**
   * Determines if a name change is significant enough to warrant summary regeneration
   */
  private isSignificantNameChange(oldName: string, newName: string): boolean {
    // Remove common business suffixes and normalize for comparison
    const normalize = (name: string) => {
      return name
        .toLowerCase()
        .replace(/\b(inc|corp|corporation|llc|ltd|limited|co|company)\b/g, '')
        .replace(/[^\w\s]/g, '')
        .trim();
    };

    const normalizedOld = normalize(oldName);
    const normalizedNew = normalize(newName);

    // If normalized names are the same, it's not significant
    if (normalizedOld === normalizedNew) {
      return false;
    }

    // If one is a subset of the other and the difference is small, not significant
    const lengthDiff = Math.abs(normalizedOld.length - normalizedNew.length);
    if (
      lengthDiff <= 3 &&
      (normalizedOld.includes(normalizedNew) ||
        normalizedNew.includes(normalizedOld))
    ) {
      return false;
    }

    // Otherwise, consider it significant
    return true;
  }
}
