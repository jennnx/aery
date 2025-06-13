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
import { ForbiddenError } from '$/core/errors';
import type { User } from '$/generated/prisma/client';

export class BusinessProfileService {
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
}
