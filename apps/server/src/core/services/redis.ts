import Redis from 'ioredis';
import type { RedisOptions } from 'ioredis';
import { getRedisUrl } from '../infrastructure/env';
import type { Env } from '../infrastructure/env';

export function createRedisClient(
  envOrUrl: Env | string,
  options?: RedisOptions
): Redis {
  const url = typeof envOrUrl === 'string' ? envOrUrl : getRedisUrl(envOrUrl);

  const redis = new Redis(url, {
    maxRetriesPerRequest: 3,
    enableReadyCheck: true,
    ...options,
  });

  redis.on('error', err => {
    console.error('Redis Client Error:', err);
  });

  redis.on('connect', () => {
    console.log('> Redis Client Connected');
  });

  return redis;
}

export type { Redis };
