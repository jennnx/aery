import { AIClientModels, type AIModels, type ToolToggleOptions } from './types';
import type { ToolSet } from 'ai';
import { fetchTool } from '../tools/fetch';
import { searchTool } from '../tools/search';

export function assertValidModel(model: string): asserts model is AIModels {
  if (!Object.values(AIClientModels).includes(model as AIModels)) {
    throw new Error(
      `Invalid model: ${model}. Allowed: ${Object.values(AIClientModels).join(', ')}`
    );
  }
}

export function buildToolSet(toggles?: ToolToggleOptions): ToolSet | undefined {
  if (!toggles) return undefined;
  const tools: ToolSet = {};
  if (toggles.fetch) tools.fetch = fetchTool();
  if (toggles.search) tools.search = searchTool(5);
  return Object.keys(tools).length > 0 ? tools : undefined;
}
