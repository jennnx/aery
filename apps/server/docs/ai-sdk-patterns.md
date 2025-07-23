# AI SDK Integration Patterns

> Last updated: January 29, 2025

The Vercel AI SDK is integrated for multi-provider LLM support with a clean dependency injection pattern.

## Available Models

Models are configured in `core/llms.ts` and available via dependency injection:

```typescript
{
  openai: {
    'o4-mini': openaiProvider('o4-mini')
  },
  google: {
    'gemini-2.0-flash-lite': googleProvider('gemini-2.0-flash-lite'),
    'gemini-2.0-flash': googleProvider('gemini-2.0-flash'),
    'gemini-2.5-flash-preview-05-20': googleProvider('gemini-2.5-flash-preview-05-20'),
    'gemini-2.5-pro-preview-06-05': googleProvider('gemini-2.5-pro-preview-06-05')
  },
  claude: {
    'claude-4-opus': anthropicProvider('claude-4-opus-20250514'),
    'claude-4-sonnet': anthropicProvider('claude-4-sonnet-20250514')
  }
}
```

## Using AI Models in Services

Services receive models via constructor injection:

```typescript
import type { LanguageModel } from "ai";
import { generateObject, generateText } from "ai";

export class MyAIService {
  constructor(
    private model: LanguageModel,
    private logger: Logger
  ) {}

  // Structured output with Zod schema
  async analyzeData(input: string) {
    const { object } = await generateObject({
      model: this.model,
      schema: MyResponseSchema, // Zod schema
      prompt: `Analyze: ${input}`,
    });
    return object;
  }

  // Simple text generation
  async generateDescription(item: string) {
    const { text } = await generateText({
      model: this.model,
      prompt: `Describe ${item} concisely`,
    });
    return text;
  }
}
```

## Using AI Models in Routes

Access models via the injected `llms` binding:

```typescript
router.post("/analyze", async c => {
  const llms = c.get("llms");
  const logger = c.get("logger");

  // Create service with preferred model
  const service = new MyAIService(llms.claude["claude-4-sonnet"], logger);

  const result = await service.analyzeData(c.req.body);
  return c.json({ ok: true, data: result });
});
```

## Direct Model Usage in Routes

For simple cases, use models directly:

```typescript
router.post("/quick-summary", async c => {
  const llms = c.get("llms");
  const { text } = c.req.json();

  const { text: summary } = await generateText({
    model: llms.openai["o4-mini"],
    prompt: `Summarize in one sentence: ${text}`,
  });

  return c.json({ ok: true, data: { summary } });
});
```

## Testing AI-Powered Code

Mock AI SDK functions in tests:

```typescript
import { vi } from "vitest";
import { generateObject } from "ai";

// Mock the AI SDK
vi.mock("ai", () => ({
  generateObject: vi.fn(),
  generateText: vi.fn(),
}));

// In your test
it("should analyze data", async () => {
  const mockResponse = { isValid: true, score: 0.9 };

  vi.mocked(generateObject).mockResolvedValue({
    object: mockResponse,
  } as any);

  const result = await service.analyzeData("test input");
  expect(result).toEqual(mockResponse);
});
```

## Integration Tests with Real APIs

For integration tests that make real API calls:

```typescript
describe("AI Integration Tests", () => {
  let llms: LLMs;

  beforeAll(() => {
    const env = {
      OPENAI_API_KEY: process.env.OPENAI_API_KEY || "",
      // ... other keys
    } as any;

    llms = createLLMs(env);
  });

  it("should generate text with OpenAI", async () => {
    const { text } = await generateText({
      model: llms.openai["o4-mini"],
      prompt: "Say hello",
    });

    expect(text).toBeTruthy();
  }, 30000); // 30s timeout for API calls
});
```
