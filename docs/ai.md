# AI Inference Documentation

This document covers AI inference patterns in our application: API setup, invocation methods, schema enforcement, prompting, and tool calling.

---

## AI Client Setup

**AIClient** is a lightweight wrapper that provides typed access to OpenRouter models. It does NOT provide inference methods directly - it only returns model instances to use with Vercel AI SDK functions.

**Location:** `packages/ai/src/lib/ai-client.ts`

```typescript
import { AIClient } from '@aery/ai';

export const ai = new AIClient({
  apiKey: process.env.OPENROUTER_API_KEY!,
  defaultModel: 'GROK_4_1_FAST', // or 'GPT_5_2_CHAT'
});

const model = ai.defaultModel(); // Get default model - returns OpenRouter chat model
const customModel = ai.model('GPT_5_2'); // Get specific model
```

**Available Models:**
- `GROK_4_1_FAST` - Default, fast responses
- `GPT_5_2_CHAT` - OpenAI's latest chat-optimized model
- `GPT_5_2` - OpenAI's latest text-only model
- `GEMINI_2_5_FLASH` - Google's Gemini

---

## Ways to Invoke AI/LLM Calls (Vercel AI SDK)

Use these Vercel AI SDK functions with models from AIClient:

### 1. `generateText()` - Unstructured Text

```typescript
import { generateText } from 'ai';
import { ai } from '../lib/ai';

const { text } = await generateText({
  model: ai.defaultModel(),
  prompt: 'Your prompt here',
  providerOptions: {
    openrouter: {
      user: userId,
      reasoning: { effort: 'medium', enabled: true },
    },
  },
});
```

### 2. `generateObject()` - Type-Safe Structured Output

Use for schema-conforming, type-safe data.

```typescript
import { generateObject } from 'ai';
import { z } from 'zod';

const QuizSchema = z.object({
  title: z.string().describe('Compelling quiz title (max 10 words)'),
  questions: z.array(QuestionSchema),
});

const { object: quiz } = await generateObject({
  model: ai.defaultModel(),
  system: 'You generate quiz content in JSON format.',
  prompt: userPrompt,
  schema: QuizSchema, // ← Enforces structure
});
```

### 3. `Agent.stream()` - Conversational Agents with Tools

For multi-turn conversations with tool support and streaming.

```typescript
import { Experimental_Agent as Agent, convertToModelMessages } from 'ai';

const myAgent = new Agent({
  model: ai.defaultModel(),
  system: systemPrompt,
  tools: myTools,
});

export const streamChat = httpAction(async (_, request) => {
  const { messages } = await request.json();

  const responseStream = myAgent
    .stream({
      messages: convertToModelMessages(messages),
      providerOptions: {
        openrouter: {
          user: userId,
          reasoning: { enabled: false },
        },
      },
    })
    .toUIMessageStreamResponse();

  return new Response(responseStream.body, {
    status: responseStream.status,
    headers: responseStream.headers,
  });
});
```

### 4. With Tools and Stop Conditions

```typescript
import { generateText, stepCountIs } from 'ai';
import { ai, tools } from '../lib/ai';

const { text } = await generateText({
  model: ai.defaultModel(),
  prompt: buildPrompt(data),
  toolChoice: 'auto',
  tools,
  stopWhen: stepCountIs(7),
});
```

---

## Schema Enforcement

We use **Zod** for runtime validation and type inference.

### Schema Definition Pattern

Use Zod v3 for all schema definitions (defaults to v3):

```typescript
import z from 'zod';

export const ideationOutputSchema = z.object({
  ideaName: z.string(),
  ideaOneLiner: z.string(),
});
```

### Tool Schemas

```typescript
import { tool } from 'ai';
import z from 'zod';

export const myTool = tool({
  description: 'What this tool does',
  inputSchema: z.object({
    query: z.string(),
    n: z.number().int().min(1).max(10).default(5),
  }),
  execute: async ({ query, n }) => {
    // optional. see information below on server-side tools vs client-side tools
  },
});
```

---

## Prompt Engineering Patterns

### `aeryPrompt()` - Base Context Helper

**Location:** `packages/backend/convex/utils/aeryprompt.ts`

```typescript
export const aeryPrompt = (conversingWithUser: boolean) =>
  `<Context>You are an AI assistant as part of Aery, a B2B SaaS Platform in marketing automation.
Aery helps marketers create high-performing conversational lead magnets with AI.
${conversingWithUser ? conversingWithUserPrompt : ''}
</Context>`;
```

Always use this for consistent context:

```typescript
const myPrompt = `${aeryPrompt(true)}

You are Aery's Onboarding Assistant.
...
`;
```

Pass in `true` when the prompt is intended for a back-and-forth conversation with the user.
Use `false` when the prompt is intended for a single-turn or batch operation.

### Structured Prompts with XML Tags

```typescript
export const myPrompt = `${aeryPrompt(true)}

<context>
- Your role and goals
</context>

<workflow>
1. Step one
2. Step two
</workflow>

<tool_instructions>
  <my_tool>
  - When to call it
  - Expected behavior
  </my_tool>
</tool_instructions>

<conversation_guidelines>
- Tone and style rules
- What to avoid
</conversation_guidelines>
`;
```

### Dynamic Prompt Builders

```typescript
export const buildPrompt = (name: string, url: string, category: string) => `
${aeryPrompt(false)}

<Instructions>
Your goal here.
</Instructions>

<Context>
Name: ${name}
URL: ${url}
Category: ${category}
</Context>

<Questions>
${category === 'saas' ? SAAS_QUESTIONS : ECOM_QUESTIONS}
</Questions>
`;
```

### Key Patterns

- Use `.describe()` on all schema fields
- Be specific and direct in instructions
- Provide examples in prompts when helpful
- Structure with XML-like tags for clarity

---

## Tool Calling

### Server-Side Tools (Auto-Execute)

Have `execute` function - run automatically on server.

```typescript
import { tool } from 'ai';
import z from 'zod';

export const createSearchTool = (apiKey: string) =>
  tool({
    description: 'Search the web for information.',
    inputSchema: z.object({
      query: z.string(),
      n: z.number().int().min(1).max(10).default(5),
    }),
    execute: async ({ query, n }) => {
      // ← Runs automatically
      const results = await search(query, { numResults: n });
      return results;
    },
  });

// Usage
const { text } = await generateText({
  model: ai.defaultModel(),
  prompt: 'Research this topic',
  tools: { search: createSearchTool(apiKey) },
  toolChoice: 'auto',
});
```

### Client-Side Tools (Manual Invocation)

No `execute` - handled in UI via `onToolCall`.

```typescript
export const confirmQuizTool = tool({
  description: 'Display confirmation button',
  inputSchema: z.object({
    shortMessage: z.string().describe('Prompt shown above button'),
    specialRequests: z.string(),
  }),
  outputSchema: z.object({
    confirmed: z.boolean(),
  }),
  // ← No execute - client handles it
});
```

---

## Client-Side Tool Execution

### `onToolCall` - Handles Incoming Tool Calls

Automatically executes when client receives a tool call.

```typescript
import { useChat } from '@ai-sdk/react';

const chat = useChat({
  transport,
  sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls,

  async onToolCall({ toolCall }) {
    if (toolCall.dynamic) return; // Skip dynamic tools

    // Pattern 1: Immediate execution (no user interaction)
    if (toolCall.toolName === 'startResearchSilentlyTool') {
      const { businessName, normalizedUrl, category } = toolCall.input;

      try {
        const scheduledId = await startBusinessProfiling({
          name: businessName,
          websiteUrl: normalizedUrl,
          category,
        });

        chat.addToolResult({
          tool: 'startResearchSilentlyTool',
          toolCallId: toolCall.toolCallId,
          output: {
            success: Boolean(scheduledId),
            jobId: scheduledId ?? null,
            error: null,
          },
        });
      } catch (error) {
        chat.addToolResult({
          tool: 'startResearchSilentlyTool',
          toolCallId: toolCall.toolCallId,
          output: {
            success: false,
            error: error instanceof Error ? error.message : 'Failed',
          },
        });
      }
      return;
    }

    // Pattern 2: Deferred execution (user interaction required)
    // For deferred execution, the onToolCall handler is completely optional
    if (toolCall.toolName === 'confirmOnboardingQuiz') {
      // Store for later - waiting for user to click button
      confirmPayloadRef.current = {
        toolCallId: toolCall.toolCallId,
        input: toolCall.input,
      };
      // Don't call addToolResult yet
      return;
    }
  },
});
```

### `addToolResult` - Completes Tool Calls

Sends tool result back to server and triggers AI response.

```typescript
// Immediate (from onToolCall)
chat.addToolResult({
  tool: 'toolName',
  toolCallId: 'tool-call-id',
  output: {
    /* matches outputSchema */
  },
});

// Deferred (from button click)
const handleConfirm = useCallback(() => {
  const payload = confirmPayloadRef.current;
  if (!payload) return;

  chat.addToolResult({
    tool: 'confirmOnboardingQuiz',
    toolCallId: payload.toolCallId,
    output: { confirmed: true },
  });
}, [chat]);
```

---

## The Tool Call Cycle

### Server-Side Flow (Automatic)

1. AI decides to use tool
2. Server receives tool call
3. **`execute()` runs immediately**
4. Result automatically sent to AI
5. AI continues with result

### Client-Side Flow (Manual)

#### Pattern A: Immediate Execution

1. AI calls tool
2. Client receives in `onToolCall`
3. **Client executes immediately** (mutation/action)
4. **Client calls `addToolResult()`**
5. Result sent to server
6. AI continues

```typescript
async onToolCall({ toolCall }) {
  if (toolCall.toolName === 'saveTool') {
    const result = await saveMutation(toolCall.input);

    chat.addToolResult({
      tool: 'saveTool',
      toolCallId: toolCall.toolCallId,
      output: { success: true, data: result },
    });
  }
}
```

#### Pattern B: User Interaction Required

1. AI calls tool
2. Client receives in `onToolCall`
3. **Client stores toolCall, displays UI**
4. ... waits for user ...
5. **User interacts (clicks button)**
6. **Client calls `addToolResult()`**
7. Result sent to server
8. AI continues

```typescript
// In onToolCall
async onToolCall({ toolCall }) {
  if (toolCall.toolName === 'confirmTool') {
    confirmPayloadRef.current = {
      toolCallId: toolCall.toolCallId,
      input: toolCall.input,
    };
    // UI displays button, waits...
  }
}

// Button click handler
const onConfirm = useCallback(() => {
  const payload = confirmPayloadRef.current;
  chat.addToolResult({
    tool: 'confirmTool',
    toolCallId: payload.toolCallId,
    output: { confirmed: true },
  });
}, [chat]);
```

### Pattern Summary Table

| Tool Type                | Has `execute`? | Runs Where? | `addToolResult` By | Timing    |
| ------------------------ | -------------- | ----------- | ------------------ | --------- |
| **Server-Side**          | ✅ Yes         | Server      | Automatic (AI SDK) | Immediate |
| **Client-Side (Auto)**   | ❌ No          | Client      | `onToolCall`       | Immediate |
| **Client-Side (Manual)** | ❌ No          | Client      | User handler       | Deferred  |

---

## Quick Reference

### Creating a New Chat Flow

1. Define tools (server + client mix)
2. Create `Agent` with system prompt and tools
3. Set up HTTP endpoint for streaming
4. Create transport on client
5. Use `useChat` with `onToolCall` handler
6. Render messages with UI components

### Type Safety

```typescript
import type { InferUITools, UIMessage } from 'ai';

export type MyToolSet = InferUITools<typeof myTools>;

export type MyChatMessage = UIMessage<MyMetadata, never, MyToolSet>;
```

### Error Handling Pattern

```typescript
try {
  const result = await operation();
  chat.addToolResult({
    tool: 'myTool',
    toolCallId,
    output: { success: true, data: result },
  });
} catch (error) {
  chat.addToolResult({
    tool: 'myTool',
    toolCallId,
    output: {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    },
  });
}
```

## Quiz Creation Flow

Quiz creation starts in the new-quiz chat UI, where `NewQuizChatContainer` wires the ideation conversation to our Convex agent endpoint and issues the follow-up mutations once the user (or assistant) confirms a plan. The hook `useNewQuizIdeaChat` authenticates against `/ideate/chat`, so every turn is streamed through `streamIdeationChat`, which selects either the “has idea” or “no idea” agent and equips it with our tool set. The agent can trigger `ideateQuiz` mid-chat to fetch research-backed ideas, and the resulting tool outputs drive the confirmation card that eventually calls `beginQuizCreation`.

`beginQuizCreation` normalizes that confirmation across both flows: it checks ownership, fetches the business profile, and builds either `buildYesIdeaPrompt` or `buildNoIdeaPrompt` so the action receives one consistent prompt string. It immediately calls `createMinimalQuiz` to reserve a quiz record, seed a default draft, and ensure the user is marked onboarded when appropriate, then enqueues `api.quizzes.actions.generateQuiz` while storing the resulting `creationJobId`. Onboarding reuses the same pipeline—`createOnboardingQuiz` first produces a title and purpose via `generateOnboardingMetadata`, then schedules the identical public action so newcomers land in the editor while the job completes.

`api.quizzes.actions.generateQuiz` runs out of band on the scheduler and performs three generations in parallel with plain TypeScript helpers: Questions (via `quizGenerationSystemPrompt` → `LLMQuestionSchema` → `convertLLMQuestionsToDraft` → `assignQuestionAndOptionIds`), Welcome Screen (using `WelcomeScreenReleaseSchema`, no images), and Output Instructions (using `generateOutputInstructions` to populate `results.outputInstructions`). If any subtask fails, the action throws and nothing is written. On success, the action calls `internal.quizzes.mutations.finalizeQuizGeneration`, which now requires and persists `Q`, `C.welcome`, and `results` (including `results.outputInstructions`) into the single editor draft.

---

**Key Resources:**

- AI SDK: [sdk.vercel.ai/docs](https://sdk.vercel.ai/docs)
- Zod: [zod.dev](https://zod.dev)

**Last Updated:** 2025-10-03
