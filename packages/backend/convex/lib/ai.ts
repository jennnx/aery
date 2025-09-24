import { AIClient } from '@aery/ai';

export const ai = new AIClient({
  apiKey: process.env.OPENROUTER_API_KEY!,
});
