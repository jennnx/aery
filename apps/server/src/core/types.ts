import type { PrismaClient } from '$/generated/prisma/client';
import type { User } from '$/generated/prisma/client';
import type { Redis } from 'ioredis';
import type { Logger } from 'pino';
import type { CronManager } from './cron';
import type { loadEnv } from './env';
import type { WorkerService } from './worker';
import type { LanguageModel } from 'ai';

export type LLMs = {
  openai: {
    'gpt-4o-mini': LanguageModel;
  };
  google: {
    'gemini-2.0-flash-exp': LanguageModel;
    'gemini-2.5-flash': LanguageModel;
    'gemini-2.5-pro': LanguageModel;
  };
  claude: {
    'claude-3-5-sonnet-20241022': LanguageModel;
    'claude-3-opus-20240229': LanguageModel;
  };
};

export type AppBindings = {
  prisma: PrismaClient;
  redis: Redis;
  logger: Logger;
  env: ReturnType<typeof loadEnv>;
  cron: CronManager;
  worker: WorkerService;
  llms: LLMs;
};

export type AppVariables = {
  user: User;
  activeBusinessProfileId: string;
  requestId: string;
  sessionId: string;
};

export type AppContext = {
  Bindings: AppBindings;
  Variables: AppVariables & AppBindings;
};

export type { User };
