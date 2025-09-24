import type { Tool } from 'ai';
import { searchTool } from './search';
import { fetchTool } from './fetch';

const TOOL_MAP = {
  fetch: fetchTool,
  search: searchTool,
} as const satisfies Record<string, Tool>;

type ToolName = keyof typeof TOOL_MAP;

/**
 * Given a flags object like { fetch: true, search: false },
 * return a type with ONLY the keys whose flag is `true`,
 * each mapped to `Tool`.
 *
 * Examples:
 *  - { fetch: true }            -> { fetch: Tool }
 *  - { fetch: true, search: true } -> { fetch: Tool, search: Tool }
 *  - {}                         -> {}
 */
type SelectedTools<TFlags extends Partial<Record<ToolName, boolean>>> = {
  [K in keyof TFlags as TFlags[K] extends true ? K : never]: Tool;
};

export function createToolSet<
  TFlags extends Partial<Record<ToolName, boolean>>,
>(options: TFlags): SelectedTools<TFlags> {
  const out: Partial<Record<ToolName, Tool>> = {};

  (Object.keys(TOOL_MAP) as ToolName[]).forEach(key => {
    if (options[key] === true) {
      out[key] = TOOL_MAP[key];
    }
  });

  return out as SelectedTools<TFlags>;
}
