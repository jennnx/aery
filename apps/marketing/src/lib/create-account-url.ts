import process from 'node:process';

const DEFAULT_APP_URL = 'http://localhost:3000';
const FALLBACK_SIGNUP_PATH = '/signup';

function resolveFallbackSignupUrl(): string {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;

  if (appUrl && isValidUrl(appUrl)) {
    return new URL(FALLBACK_SIGNUP_PATH, appUrl).toString();
  }

  return new URL(FALLBACK_SIGNUP_PATH, DEFAULT_APP_URL).toString();
}

function getBaseCreateAccountUrl(): string {
  const envUrl = process.env.VITE_AERYS_CREATE_ACCOUNT_URL;
  if (envUrl && isValidUrl(envUrl)) {
    return envUrl;
  }
  return resolveFallbackSignupUrl();
}

function isValidUrl(value: string): boolean {
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}

export type CreateAccountUrlOptions = {
  plan?: string | null;
  interval?: 'month' | 'year' | null;
  source?: string | null;
};

export function getCreateAccountUrl(options?: CreateAccountUrlOptions): string {
  const base = getBaseCreateAccountUrl();
  const url = new URL(base);

  if (!options) {
    return url.toString();
  }

  const { plan, interval, source } = options;
  if (plan) {
    url.searchParams.set('plan', plan);
  }
  if (interval) {
    url.searchParams.set('interval', interval);
  }
  if (source) {
    url.searchParams.set('source', source);
  }

  return url.toString();
}

export const CREATE_ACCOUNT_URL = getCreateAccountUrl();
