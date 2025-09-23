import type { LanguageModel } from 'ai';
import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import type { z } from 'zod';
import type {
  AIClientModels,
  AIGenerateObjectOptions,
  AIGenerateOptions,
  AIGenerateTextOptions,
  AIModels,
  AIStreamGenerateOptions,
  AIStreamTextOptions,
} from './types';
import { assertValidModel } from './util';
import { text as textFn } from './text';
import { stream as streamFn } from './stream';
import { json as jsonFn } from './json';
import { generate as generateFn } from './generate';
import { streamGenerate as streamGenerateFn } from './stream-generate';

type OpenRouterClient = ReturnType<typeof createOpenRouter>;

export class AIClient {
  static readonly Models = {
    GROK_4_FAST: 'x-ai/grok-4-fast:free',
    GPT_5: 'openai/gpt-5',
  } as const satisfies typeof AIClientModels;

  private readonly openrouter: OpenRouterClient;
  private readonly defaultModel: AIModels;

  constructor(config: { apiKey: string; defaultModel?: AIModels }) {
    if (!config?.apiKey) {
      throw new Error('AIClient: apiKey is required');
    }
    const model = config.defaultModel ?? AIClient.Models.GROK_4_FAST;
    assertValidModel(model);

    this.openrouter = createOpenRouter({
      apiKey: config.apiKey,
      baseURL: 'https://openrouter.ai/api/v1',
    });
    this.defaultModel = model;
  }

  async text(
    prompt: string,
    options?: Partial<AIGenerateTextOptions>
  ): Promise<string> {
    const model = options?.model ?? this.defaultModel;
    assertValidModel(model);
    return textFn({
      model: this.openrouter.chat(model, buildChatSettings(options)),
      prompt,
      options,
    });
  }

  async stream(prompt: string, options?: Partial<AIStreamTextOptions>) {
    const model = options?.model ?? this.defaultModel;
    assertValidModel(model);
    return streamFn({
      model: this.openrouter.chat(model, buildChatSettings(options)),
      prompt,
      options,
    });
  }

  async json<T extends z.ZodSchema<unknown>>(
    prompt: string,
    schema: T,
    options?: Partial<AIGenerateObjectOptions>
  ): Promise<z.infer<T>> {
    const model = options?.model ?? this.defaultModel;
    assertValidModel(model);
    return jsonFn({
      model: this.openrouter.chat(model, buildChatSettings(options)),
      prompt,
      schema,
      options,
    });
  }

  async generate(options: AIGenerateOptions) {
    const model = options.model ?? this.defaultModel;
    assertValidModel(model);
    return generateFn({
      model: this.openrouter.chat(model, buildChatSettings(options)),
      options,
    });
  }

  async streamGenerate(options: AIStreamGenerateOptions) {
    const model = options.model ?? this.defaultModel;
    assertValidModel(model);
    return streamGenerateFn({
      model: this.openrouter.chat(model, buildChatSettings(options)),
      options,
    });
  }

  close(): void {
    // No-op: the provider does not require explicit teardown at this time.
  }
}

/**
 * Lightweight helper for callers that need a raw LanguageModelV2 instance
 * (e.g. Agents). Prefer using AIClient methods where possible.
 */
export function createChatModel(config: {
  apiKey: string;
  model?: AIModels;
}): LanguageModel {
  if (!config?.apiKey) {
    throw new Error('createChatModel: apiKey is required');
  }
  const model = config.model ?? AIClient.Models.GROK_4_FAST;
  assertValidModel(model);
  const openrouter = createOpenRouter({
    apiKey: config.apiKey,
    baseURL: 'https://openrouter.ai/api/v1',
  });
  return openrouter.chat(model);
}

function buildChatSettings(
  options?: Partial<
    | AIGenerateTextOptions
    | AIStreamTextOptions
    | AIGenerateObjectOptions
    | AIGenerateOptions
  >
): Parameters<OpenRouterClient['chat']>[1] | undefined {
  if (!options) return undefined;
  const effort = options.reasoningEffort;
  const maxTokens = options.reasoningMaxTokens;
  if (typeof maxTokens === 'number') {
    return { reasoning: { max_tokens: maxTokens } };
  }
  if (effort) {
    return { reasoning: { effort } };
  }
  return undefined;
}
