import type { Tool } from 'ai';
import { createSearchTool } from './search';
import { createFetchTool } from './fetch';

// Build-time factory for a toolset that is bound to a provider key.
export function createToolSet(options: {
  fetch?: boolean;
  search?: boolean;
  exaApiKey: string;
}): Record<string, Tool> {
  const out: Record<string, Tool> = {};
  if (options.fetch) out.fetch = createFetchTool(options.exaApiKey);
  if (options.search) out.search = createSearchTool(options.exaApiKey);
  return out;
}
