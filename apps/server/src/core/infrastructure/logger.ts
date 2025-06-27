import pino from 'pino';
import type { Logger } from 'pino';

// Common sensitive data fields to redact
const SENSITIVE_FIELDS = [
  // Authentication & Authorization
  'password',
  'token',
  'accessToken',
  'access_token',
  'refreshToken',
  'refresh_token',
  'apiKey',
  'api_key',
  'secret',
  'privateKey',
  'private_key',
  'publicKey',
  'public_key',
  'authorization',
  'auth',
  'bearer',
  'jwt',
  'sessionId',
  'session_id',

  // Personal Information
  'ssn',
  'social_security_number',
  'creditCard',
  'credit_card',
  'cardNumber',
  'card_number',
  'cvv',
  'cvv2',
  'pin',
  'passport',
  'license',
  'email', // Consider if you want to redact emails
  'phone',
  'phoneNumber',
  'phone_number',

  // Database & System
  'connectionString',
  'connection_string',
  'databaseUrl',
  'database_url',
  'dbPassword',
  'db_password',
  'host',
  'hostname',

  // Nested object patterns
  'user.password',
  'auth.token',
  'credentials.password',
  'credentials.secret',
  'config.secret',
  'env.secret',
  'headers.authorization',
  'headers.cookie',
  'req.headers.authorization',
  'req.headers.cookie',
  'res.headers["set-cookie"]',

  // Array patterns for multiple entries
  'users[*].password',
  'tokens[*]',
  'credentials[*].secret',
];

export interface LoggerOptions extends pino.LoggerOptions {
  /**
   * Additional sensitive fields to redact beyond the default set
   */
  additionalRedactFields?: string[];

  /**
   * Custom redaction censor text (default: '[REDACTED]')
   */
  redactionCensor?: string;

  /**
   * Whether to remove redacted fields entirely instead of censoring (default: false)
   */
  removeRedactedFields?: boolean;

  /**
   * Override the default sensitive fields entirely
   */
  overrideSensitiveFields?: string[];
}

export function createLogger(options?: LoggerOptions): Logger {
  const {
    additionalRedactFields = [],
    redactionCensor = '[REDACTED]',
    removeRedactedFields = false,
    overrideSensitiveFields,
    ...pinoOptions
  } = options || {};

  // Only enable redaction in production
  const isProduction = process.env.NODE_ENV === 'production';
  const isTest = process.env.NODE_ENV === 'test';

  // Determine which fields to redact (only if in production)
  const fieldsToRedact = overrideSensitiveFields || [
    ...SENSITIVE_FIELDS,
    ...additionalRedactFields,
  ];

  const redactionConfig = isProduction
    ? {
        paths: fieldsToRedact,
        censor: redactionCensor,
        remove: removeRedactedFields,
      }
    : undefined;

  // Determine log level based on environment
  let logLevel: string;
  if (process.env.LOG_LEVEL) {
    // Allow explicit override via environment variable
    logLevel = process.env.LOG_LEVEL;
  } else if (isTest) {
    // Silent during tests to avoid noise
    logLevel = 'silent';
  } else if (isProduction) {
    // Info and above in production
    logLevel = 'info';
  } else {
    // Debug and above in development
    logLevel = 'debug';
  }

  return pino({
    level: logLevel,
    // Only apply redaction in production
    ...(redactionConfig && { redact: redactionConfig }),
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
    ...pinoOptions,
  });
}

export const defaultLogger = createLogger();

export type { Logger };
