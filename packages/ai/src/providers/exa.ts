import Exa from 'exa-js';

// Browser-safe provider; callers pass the key explicitly from backend config.
export function createExaClient(apiKey: string): Exa {
  if (!apiKey) throw new Error('EXA_API_KEY is not set');
  return new Exa(apiKey);
}
