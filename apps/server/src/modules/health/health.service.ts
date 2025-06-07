import type { PrismaClient } from '$/generated/prisma/client';
import type { Logger } from 'pino';
import type { Redis } from 'ioredis';

export class HealthService {
  constructor(
    private prisma: PrismaClient,
    private redis: Redis
  ) {}

  // Service methods will be defined here

  /**
   *
   * @
   */
  async getHealth() {
    const pgRecord = await this.prisma.health.upsert({
      where: {
        id: 0,
      },
      update: {
        count: {
          increment: 1,
        },
      },
      create: {
        count: 1,
      },
    });

    const redisRecord = await this.redis.incr('health:count');

    return {
      pg: pgRecord.count,
      redis: redisRecord,
    };
  }
}
