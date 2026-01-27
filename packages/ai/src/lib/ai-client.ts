import { createOpenRouter } from '@openrouter/ai-sdk-provider';

type OpenRouterClient = ReturnType<typeof createOpenRouter>;

type SupportedModel =
  | 'GROK_4_1_FAST'
  | 'GPT_5_2_CHAT'
  | 'GPT_5_2'
  | 'GPT_OSS_120B'
  | 'GEMINI_3_PRO'
  | 'GEMINI_3_FLASH'
  | 'CLAUDE_SONNET_4_5';
const DEFAULT_MODEL: SupportedModel = 'GROK_4_1_FAST';

export class AIClient {
  static readonly Models = {
    GROK_4_1_FAST: 'x-ai/grok-4.1-fast',
    GPT_5_2_CHAT: 'openai/gpt-5.2-chat',
    GPT_5_2: 'openai/gpt-5.2',
    GPT_OSS_120B: 'openai/gpt-oss-120b',
    GEMINI_2_5_FLASH: 'google/gemini-2.5-flash',
    GEMINI_3_PRO: 'google/gemini-3-pro-preview',
    GEMINI_3_FLASH: 'google/gemini-3-flash-preview',
    CLAUDE_SONNET_4_5: 'anthropic/claude-sonnet-4.5',
  } as const;

  private readonly openrouter: OpenRouterClient;
  private readonly defaultModelName: SupportedModel;

  constructor(options: { apiKey: string; defaultModel?: SupportedModel }) {
    this.openrouter = createOpenRouter({ apiKey: options.apiKey });
    this.defaultModelName = options.defaultModel ?? DEFAULT_MODEL;
  }

  /**
   *
   * @param model String name of the model.
   * @returns Strongly-typed OpenRouter chat model
   */
  model(model: SupportedModel): ReturnType<typeof this.openrouter.chat> {
    const modelId = AIClient.Models[model ?? this.defaultModelName];

    if (!modelId) {
      throw new Error(`Model ${model ?? this.defaultModelName} not supported`);
    }

    return this.openrouter.chat(modelId, {
      includeReasoning: true,
    });
  }

  defaultModel(): ReturnType<typeof this.openrouter.chat> {
    return this.model(this.defaultModelName);
  }
}
