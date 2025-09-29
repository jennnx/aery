import {
  AIClient,
  createSearchTool,
  createFetchTool,
  EmbeddingClient,
} from '@aery/ai';
import { createToolSet } from '@aery/ai';

export const ai = new AIClient({
  apiKey: process.env.OPENROUTER_API_KEY!,
});

// Bind EXA API key centrally to avoid leaking secrets into tool schemas.
// Server-only: reads process.env and constructs tool instances with key baked in.
export const tools = createToolSet({
  fetch: true,
  search: true,
  exaApiKey: process.env.EXA_API_KEY!,
}) as {
  fetch: ReturnType<typeof createFetchTool>;
  search: ReturnType<typeof createSearchTool>;
};

export const embedding = new EmbeddingClient({
  apiKey: process.env.OPENAI_API_KEY!,
});
