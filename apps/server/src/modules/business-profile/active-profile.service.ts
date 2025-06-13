import type { Redis } from 'ioredis';
import type { Logger } from 'pino';

const ACTIVE_PROFILE_EXPIRY_SECONDS = 7 * 24 * 60 * 60; // 7 days

export class ActiveProfileService {
  constructor(
    private redis: Redis,
    private logger: Logger
  ) {}

  private getKey(sessionId: string): string {
    return `session:${sessionId}:activeProfileId`;
  }

  async set(sessionId: string, profileId: string): Promise<void> {
    const key = this.getKey(sessionId);
    this.logger.debug({ key, profileId }, 'Setting active business profile');
    await this.redis.set(key, profileId, 'EX', ACTIVE_PROFILE_EXPIRY_SECONDS);
  }

  /**
   * Get the active business profile for a session.
   *
   * This method will automatically refresh the expiry of the active profile.
   *
   * @param sessionId - The session ID.
   * @returns The active business profile ID, or null if no active profile is set.
   */
  async get(sessionId: string): Promise<string | null> {
    const key = this.getKey(sessionId);
    this.logger.debug({ key }, 'Getting active business profile');
    return this.redis.getex(key, 'EX', ACTIVE_PROFILE_EXPIRY_SECONDS);
  }

  async clear(sessionId: string): Promise<void> {
    const key = this.getKey(sessionId);
    this.logger.debug({ key }, 'Clearing active business profile');
    await this.redis.del(key);
  }
}
