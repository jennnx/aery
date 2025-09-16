import { createHmac } from 'node:crypto';
import type { WorkOSUserId } from '../users/ids';

let cachedHashSecret: string | undefined;

const getHashSecret = (): string => {
  if (cachedHashSecret) {
    return cachedHashSecret;
  }

  const secret = process.env.PROVIDER_USER_HASH_SECRET;
  if (!secret) {
    throw new Error('Missing PROVIDER_USER_HASH_SECRET environment variable');
  }

  cachedHashSecret = secret;
  return cachedHashSecret;
};

export const hashUserId = (userId: WorkOSUserId | string): string => {
  const secret = getHashSecret();
  return createHmac('sha256', secret).update(userId).digest('hex');
};
