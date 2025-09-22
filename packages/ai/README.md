@aery/ai

Shared AI client built on AI SDK v5 with OpenRouter provider.

Note: Plumbing only. No existing code was changed. Consumers can opt-in later.

Usage

```ts
import { AIClient } from '@aery/ai';
import { z } from 'zod';

const ai = new AIClient({ apiKey: process.env.OPENROUTER_API_KEY! });

const text = await ai.text('Hello world');

const schema = z.object({ foo: z.string() });
const obj = await ai.json('Return {"foo":"bar"}', schema);
```

