import pino from 'pino';
import type { Logger } from 'pino';

export function createLogger(options?: pino.LoggerOptions): Logger {
  return pino({
    level: process.env.LOG_LEVEL || 'info',
    transport:
      process.env.NODE_ENV === 'development'
        ? {
            target: 'pino-pretty',
            options: {
              colorize: true,
              translateTime: 'HH:MM:ss Z',
              ignore: 'pid,hostname',
            },
          }
        : undefined,
    ...options,
  });
}

export const defaultLogger = createLogger();

export type { Logger };
