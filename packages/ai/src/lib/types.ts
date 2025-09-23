import type { z } from 'zod';
import type { ModelMessage, ToolSet, ToolChoice, StopCondition } from 'ai';

export type { OpenRouterProviderOptions } from '@openrouter/ai-sdk-provider';

export type ReasoningEffort = 'low' | 'medium' | 'high';

export type AIModels = (typeof AIClientModels)[keyof typeof AIClientModels];

export const AIClientModels = {
  GROK_4_FAST: 'x-ai/grok-4-fast:free',
  GPT_5: 'openai/gpt-5',
} as const;

export type AIBaseOptions = {
  model?: AIModels;
  temperature?: number;
  maxOutputTokens?: number;
  system?: string;
  // passthrough bag for provider-specific options
  providerOptions?: ProviderOptionsLike;
  // optional OpenRouter reasoning controls
  reasoningEffort?: ReasoningEffort;
  reasoningMaxTokens?: number;
  // tool plumbing
  tools?: ToolToggleOptions;
  toolChoice?: ToolChoice<ToolSet>;
  stopWhen?: StopCondition<ToolSet> | Array<StopCondition<ToolSet>>;
};

export type AIGenerateTextOptions = AIBaseOptions & { stream?: false };
export type AIStreamTextOptions = AIBaseOptions & { stream: true };

export type AIGenerateObjectOptions = AIBaseOptions & {
  schema: z.ZodSchema;
};

export type AIGenerateOptions = AIBaseOptions & {
  prompt?: string;
  messages?: Array<ModelMessage>;
};

export type AIStreamGenerateOptions = AIGenerateOptions;

// Local structural equivalents to AI SDK types to avoid importing deep provider types
export type JSONValueLike =
  | string
  | number
  | boolean
  | null
  | { [k: string]: JSONValueLike }
  | Array<JSONValueLike>;

export type ProviderOptionsLike = Record<string, Record<string, JSONValueLike>>;

export type ToolToggleOptions = {
  fetch?: boolean;
  search?: boolean;
};
