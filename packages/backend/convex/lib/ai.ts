import {
  AIClient,
  type createFetchTool,
  type createSearchTool,
  createToolSet,
  EmbeddingClient,
} from '@aery/ai';
import { RAG } from '@convex-dev/rag';
import { components } from '../_generated/api';
import { env } from './env';

export const ai = new AIClient({
  apiKey: env.OPENROUTER_API_KEY,
});

// Bind EXA API key centrally to avoid leaking secrets into tool schemas.
// Server-only: reads env and constructs tool instances with key baked in.
export const tools = createToolSet({
  fetch: true,
  search: true,
  exaApiKey: env.EXA_API_KEY,
}) as {
  fetch: ReturnType<typeof createFetchTool>;
  search: ReturnType<typeof createSearchTool>;
};

export const embedding = new EmbeddingClient({
  apiKey: env.OPENAI_API_KEY,
});

export const rag = new RAG(components.rag, {
  textEmbeddingModel: embedding.model('text-embedding-3-large'),
  embeddingDimension: EmbeddingClient.Dimensions.OPENAI_TEXT_EMBEDDING_3_LARGE,
});
