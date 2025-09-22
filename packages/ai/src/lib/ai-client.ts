import { generateObject, generateText, streamText } from 'ai';
import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import type { z } from 'zod';
import type {
  AIBaseOptions,
  AIClientModels,
  AIGenerateObjectOptions,
  AIGenerateOptions,
  AIGenerateTextOptions,
  AIModels,
  AIStreamGenerateOptions,
  AIStreamTextOptions,
  ReasoningEffort,
} from './types';

type OpenRouterClient = ReturnType<typeof createOpenRouter>;

function assertValidModel(model: string): asserts model is AIModels {
  if (!Object.values(AIClient.Models).includes(model as AIModels)) {
    throw new Error(
      `Invalid model: ${model}. Allowed: ${Object.values(AIClient.Models).join(', ')}`
    );
  }
}

function applyReasoningPrompt(
  system: string | undefined,
  reasoning: boolean | undefined,
  effort: ReasoningEffort
): string | undefined {
  if (!reasoning) return system;
  const prefix =
    effort === 'high'
      ? 'Think step-by-step with detailed reasoning before responding.'
      : effort === 'low'
        ? 'Briefly think step-by-step before responding.'
        : 'Think step-by-step before responding.';
  return system ? `${prefix}\n\n${system}` : prefix;
}

function withWebSearchTool(tools: AIBaseOptions['tools'], webSearch?: boolean) {
  // Callers may pass a tool set; we don't inject any default tool to preserve types.
  if (tools) return tools;
  if (webSearch) return undefined;
  return undefined;
}

export class AIClient {
  static readonly Models = {
    GROK_4_FAST: 'x-ai/grok-4-fast',
    GPT_5: 'openai/gpt-5',
  } as const satisfies typeof AIClientModels;

  private readonly openrouter: OpenRouterClient;
  private readonly defaultModel: AIModels;
  private readonly defaultReasoningEffort: ReasoningEffort;

  constructor(config: {
    apiKey: string;
    defaultModel?: AIModels;
    defaultReasoningEffort?: ReasoningEffort;
  }) {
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
    this.defaultReasoningEffort = config.defaultReasoningEffort ?? 'medium';
  }

  async text(prompt: string, options?: Partial<AIGenerateTextOptions>): Promise<string> {
    const model = options?.model ?? this.defaultModel;
    assertValidModel(model);
    const system = applyReasoningPrompt(
      options?.system,
      options?.reasoning ?? true,
      options?.reasoningEffort ?? this.defaultReasoningEffort
    );

    const result = await generateText({
      model: this.openrouter.chat(model),
      prompt,
      system,
      tools: withWebSearchTool(options?.tools, options?.webSearch ?? false),
      temperature: options?.temperature,
      maxOutputTokens: options?.maxOutputTokens,
      providerOptions: options?.providerOptions,
    });
    return result.text;
  }

  async stream(
    prompt: string,
    options?: Partial<AIStreamTextOptions>
  ) {
    const model = options?.model ?? this.defaultModel;
    assertValidModel(model);
    const system = applyReasoningPrompt(
      options?.system,
      options?.reasoning ?? true,
      options?.reasoningEffort ?? this.defaultReasoningEffort
    );

    const result = await streamText({
      model: this.openrouter.chat(model),
      prompt,
      system,
      tools: withWebSearchTool(options?.tools, options?.webSearch ?? false),
      temperature: options?.temperature,
      maxOutputTokens: options?.maxOutputTokens,
      providerOptions: options?.providerOptions,
    });
    return result;
  }

  async json<T extends z.ZodSchema<unknown>>(
    prompt: string,
    schema: T,
    options?: Partial<AIGenerateObjectOptions>
  ): Promise<z.infer<T>> {
    const model = options?.model ?? this.defaultModel;
    assertValidModel(model);
    const system = applyReasoningPrompt(
      options?.system,
      options?.reasoning ?? true,
      options?.reasoningEffort ?? this.defaultReasoningEffort
    );

    const { object } = await generateObject({
      model: this.openrouter.chat(model),
      prompt,
      schema,
      system,
      tools: withWebSearchTool(options?.tools, options?.webSearch ?? false),
      temperature: options?.temperature,
      maxOutputTokens: options?.maxOutputTokens,
      providerOptions: options?.providerOptions,
    });
    return object as z.infer<T>;
  }

  async generate(options: AIGenerateOptions) {
    const model = options.model ?? this.defaultModel;
    assertValidModel(model);
    const system = applyReasoningPrompt(
      options.system,
      options.reasoning ?? true,
      options.reasoningEffort ?? this.defaultReasoningEffort
    );

    const promptOrMessages =
      options.messages !== undefined
        ? { messages: options.messages as Array<any> }
        : { prompt: options.prompt ?? '' };

    return generateText({
      model: this.openrouter.chat(model),
      ...promptOrMessages,
      system,
      tools: withWebSearchTool(options.tools, options.webSearch ?? false),
      temperature: options.temperature,
      maxOutputTokens: options.maxOutputTokens,
      providerOptions: options.providerOptions,
    });
  }

  async streamGenerate(options: AIStreamGenerateOptions) {
    const model = options.model ?? this.defaultModel;
    assertValidModel(model);
    const system = applyReasoningPrompt(
      options.system,
      options.reasoning ?? true,
      options.reasoningEffort ?? this.defaultReasoningEffort
    );

    const promptOrMessages =
      options.messages !== undefined
        ? { messages: options.messages as Array<any> }
        : { prompt: options.prompt ?? '' };

    return streamText({
      model: this.openrouter.chat(model),
      ...promptOrMessages,
      system,
      tools: withWebSearchTool(options.tools, options.webSearch ?? false),
      temperature: options.temperature,
      maxOutputTokens: options.maxOutputTokens,
      providerOptions: options.providerOptions,
    });
  }

  close(): void {
    // No-op: the provider does not require explicit teardown at this time.
  }
}

