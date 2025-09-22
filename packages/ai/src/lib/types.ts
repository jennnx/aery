import type { z } from 'zod';
import type { ToolSet, ModelMessage } from 'ai';

export type ReasoningEffort = 'low' | 'medium' | 'high';

export type AIModels =
  | typeof AIClientModels[keyof typeof AIClientModels];

export const AIClientModels = {
  GROK_4_FAST: 'x-ai/grok-4-fast',
  GPT_5: 'openai/gpt-5',
} as const;

export type AIBaseOptions = {
  model?: AIModels;
  webSearch?: boolean;
  reasoning?: boolean;
  reasoningEffort?: ReasoningEffort;
  tools?: ToolSet;
  temperature?: number;
  maxOutputTokens?: number;
  system?: string;
  // passthrough bag for provider-specific options
  providerOptions?: ProviderOptionsLike;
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

