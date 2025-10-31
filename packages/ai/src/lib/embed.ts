import { createOpenAI, type OpenAIProvider } from '@ai-sdk/openai';

export class EmbeddingClient {
  static readonly Models = {
    OPENAI_TEXT_EMBEDDING_3_LARGE: 'text-embedding-3-large',
  } as const;

  static readonly Dimensions = {
    OPENAI_TEXT_EMBEDDING_3_LARGE: 3072,
  } satisfies Record<keyof typeof EmbeddingClient.Models, number>;

  private readonly openai: OpenAIProvider;

  constructor(options: { apiKey: string }) {
    const openai = createOpenAI({ apiKey: options.apiKey });
    this.openai = openai;
  }

  model(
    model: (typeof EmbeddingClient.Models)[keyof typeof EmbeddingClient.Models]
  ): ReturnType<typeof this.openai.embedding> {
    return this.openai.embedding(model);
  }
}
