# Research Scratchpad - Vercel AI SDK

This document serves as a research scratchpad for gathering information about the Vercel AI SDK using the Context 7 tool.

## Research Session Started

- **Date**: Research session initiated
- **Tool**: Context 7 for Vercel AI SDK documentation
- **Purpose**: Comprehensive backend/server-side research and documentation

---

## Backend-First Research Findings

### 1. Installation

**Core Installation:**

```bash
# Main AI SDK package
npm install ai

# For Next.js projects (most common)
npm install ai @ai-sdk/react @ai-sdk/openai zod

# For Node.js projects
pnpm add ai @ai-sdk/openai zod dotenv
pnpm add -D @types/node tsx typescript

# For specific frameworks
npm install ai @ai-sdk/openai @ai-sdk/vue zod  # Vue/Nuxt
npm install -D ai @ai-sdk/openai @ai-sdk/svelte zod  # Svelte
```

**Provider-Specific Packages:**

- OpenAI: `@ai-sdk/openai`
- Anthropic (Claude): `@ai-sdk/anthropic`
- Google Gemini: `@ai-sdk/google` or `@ai-sdk/google-vertex`
- Other providers available via separate packages

### 2. Server Methods Available

**Core Server Methods:**

1. **`generateText()`** - Single-shot text generation

   ```typescript
   import { generateText } from "ai";
   import { openai } from "@ai-sdk/openai";

   const { text } = await generateText({
     model: openai("gpt-4o"),
     prompt: "Generate text...",
   });
   ```

2. **`streamText()`** - Streaming text generation

   ```typescript
   import { streamText } from "ai";

   const { textStream } = streamText({
     model: openai("gpt-4o"),
     prompt: "Stream text...",
   });

   for await (const textPart of textStream) {
     process.stdout.write(textPart);
   }
   ```

3. **`generateObject()`** - Structured data generation with Zod schemas

   ```typescript
   import { generateObject } from "ai";
   import { z } from "zod";

   const { object } = await generateObject({
     model: openai("gpt-4-turbo"),
     schema: z.object({
       name: z.string(),
       ingredients: z.array(z.string()),
     }),
     prompt: "Generate a recipe",
   });
   ```

4. **`streamObject()`** - Streaming structured data

   ```typescript
   import { streamObject } from "ai";

   const { partialObjectStream } = streamObject({
     model: openai("gpt-4-turbo"),
     schema: recipeSchema,
     prompt: "Generate recipe...",
   });
   ```

5. **`embed()` / `embedMany()`** - Generate embeddings

   ```typescript
   import { embed, embedMany } from "ai";

   const { embedding } = await embed({
     model: openai.embedding("text-embedding-3-small"),
     value: "text to embed",
   });
   ```

**Tool Calling:**

- Built-in support for function calling
- Automatic validation with Zod schemas
- Parallel tool execution
- Tool streaming capabilities

**Chat vs Completion:**

- Chat models: For conversational interfaces
- Completion models: For text completion tasks
- Both support streaming and non-streaming modes

### 3. Response Object Shape

**`generateText()` Response:**

```typescript
{
  text: string,                    // Generated text
  usage: {                        // Token usage
    promptTokens: number,
    completionTokens: number,
    totalTokens: number,
  },
  finishReason: 'stop' | 'length' | 'content-filter' | 'tool-calls' | 'error' | 'other' | 'unknown',
  reasoning?: string,             // For reasoning models
  sources?: Array<Source>,        // For RAG models
  warnings?: Warning[],           // Provider warnings
  response: {                     // Response metadata
    id: string,
    model: string,
    timestamp: Date,
    headers: Record<string, string>,
    body: any,
  },
  toolCalls?: ToolCall[],        // If tools were called
  toolResults?: ToolResult[],    // Tool execution results
}
```

**`streamText()` Response:**

```typescript
{
  textStream: AsyncIterable<string>,
  fullStream: AsyncIterable<TextStreamPart>,
  usage: Promise<TokenUsage>,
  response: Promise<ResponseMetadata>,
  // Utility methods
  toDataStreamResponse(): Response,
  toTextStreamResponse(): Response,
  pipeDataStreamToResponse(response): void,
}
```

**`generateObject()` Response:**

```typescript
{
  object: T,                     // Validated object matching schema
  usage: TokenUsage,
  finishReason: string,
  response: ResponseMetadata,
  warnings?: Warning[],
}
```

**`streamObject()` Response:**

```typescript
{
  partialObjectStream: AsyncIterable<DeepPartial<T>>,
  object: Promise<T>,           // Final complete object
  usage: Promise<TokenUsage>,
  response: Promise<ResponseMetadata>,
  // Utility methods
  toTextStreamResponse(): Response,
}
```

### 4. Model Provider Setup

**OpenAI Setup:**

```typescript
// Installation
npm install @ai-sdk/openai

// Environment variable
OPENAI_API_KEY=sk-your-key-here

// Basic usage
import { openai } from '@ai-sdk/openai';
const model = openai('gpt-4o');

// Custom configuration
import { createOpenAI } from '@ai-sdk/openai';
const customOpenAI = createOpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  compatibility: 'strict',
});
```

**Google Gemini Setup:**

```typescript
// Installation
npm install @ai-sdk/google

// Environment variable
GOOGLE_GENERATIVE_AI_API_KEY=your-key-here

// Basic usage
import { google } from '@ai-sdk/google';
const model = google('gemini-1.5-pro');

// Vertex AI (for production)
npm install @ai-sdk/google-vertex
import { vertex } from '@ai-sdk/google-vertex';

// Custom configuration
import { createGoogleGenerativeAI } from '@ai-sdk/google';
const customGoogle = createGoogleGenerativeAI({
  apiKey: process.env.GOOGLE_API_KEY,
  baseURL: 'custom-endpoint',
});
```

**Anthropic Claude Setup:**

```typescript
// Installation
npm install @ai-sdk/anthropic

// Environment variable
ANTHROPIC_API_KEY=sk-ant-your-key-here

// Basic usage
import { anthropic } from '@ai-sdk/anthropic';
const model = anthropic('claude-3-5-sonnet-20241022');

// Custom configuration
import { createAnthropic } from '@ai-sdk/anthropic';
const customAnthropic = createAnthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
  baseURL: 'custom-endpoint',
});
```

**Provider Registry (Multi-Provider Setup):**

```typescript
import { createProviderRegistry } from "ai";
import { openai } from "@ai-sdk/openai";
import { anthropic } from "@ai-sdk/anthropic";
import { google } from "@ai-sdk/google";

export const registry = createProviderRegistry({
  openai,
  anthropic,
  google,
});

// Usage
const model = registry.languageModel("openai:gpt-4o");
```

### Key Backend Features:

- **Type Safety**: Full TypeScript support
- **Streaming**: Real-time response streaming
- **Tool Calling**: Function execution with validation
- **Structured Output**: Zod schema validation
- **Multi-Modal**: Text, image, and file support
- **Provider Agnostic**: Unified interface across providers
- **Error Handling**: Comprehensive error types
- **Caching**: Built-in response caching support
- **Middleware**: Request/response interceptors
- **Observability**: Integration with monitoring tools
