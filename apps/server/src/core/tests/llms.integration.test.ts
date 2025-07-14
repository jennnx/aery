import { generateText } from 'ai';
import { beforeAll, describe, expect, it } from 'vitest';
import { createLLMs } from '../services/llms';
import type { LLMs } from '../services/llms';

/**
 * Integration tests for LLM providers
 *
 * These tests make real API calls and require the following environment variables:
 * - OPENAI_API_KEY
 * - GEMINI_API_KEY
 * - ANTHROPIC_API_KEY
 *
 * Skip these tests if API keys are not available.
 */
describe('LLMs Integration Tests', () => {
  let llms: LLMs;

  beforeAll(() => {
    // Create a minimal env object with just the LLM API keys
    const env = {
      OPENAI_API_KEY: process.env.OPENAI_API_KEY || '',
      GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
      ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY || '',
      // biome-ignore lint/suspicious/noExplicitAny: typing bypass for testing
    } as any; // Type assertion to bypass full env validation for integration tests

    llms = createLLMs(env);
  });

  // Helper function to check if API key is available
  const skipIfNoApiKey = (apiKey: string | undefined, provider: string) => {
    if (!apiKey) {
      console.warn(`Skipping ${provider} tests - API key not found`);
      return true;
    }
    return false;
  };

  const testPrompt =
    'What is the capital of France, in all lowercase? Just give the word, and no other text.';
  const expectedAnswer = 'paris';

  describe('OpenAI Models', () => {
    it('should work with o4-mini', async () => {
      if (skipIfNoApiKey(process.env.OPENAI_API_KEY, 'OpenAI')) {
        return;
      }

      const { text } = await generateText({
        model: llms.openai['o4-mini'],
        prompt: testPrompt,
      });

      expect(text.trim().toLowerCase()).toBe(expectedAnswer);
    }, 30000); // 30 second timeout for API calls
  });

  describe('Google Models', () => {
    it('should work with gemini-2.0-flash-lite', async () => {
      const { text } = await generateText({
        model: llms.google['gemini-2.0-flash-lite'],
        prompt: testPrompt,
      });

      expect(text.trim().toLowerCase()).toBe(expectedAnswer);
    }, 30000);

    it('should work with gemini-2.0-flash', async () => {
      const { text } = await generateText({
        model: llms.google['gemini-2.0-flash'],
        prompt: testPrompt,
      });

      expect(text.trim().toLowerCase()).toBe(expectedAnswer);
    }, 30000);

    it('should work with gemini-2.5-flash-preview-05-20', async () => {
      const { text } = await generateText({
        model: llms.google['gemini-2.5-flash-preview-05-20'],
        prompt: testPrompt,
      });

      expect(text.trim().toLowerCase()).toBe(expectedAnswer);
    }, 30000);

    it('should work with gemini-2.5-flash-lite-preview-06-17', async () => {
      const { text } = await generateText({
        model: llms.google['gemini-2.5-flash-lite-preview-06-17'],
        prompt: testPrompt,
      });

      expect(text.trim().toLowerCase()).toBe(expectedAnswer);
    }, 30000);

    it.skip('should work with gemini-2.5-pro-preview-06-05 (requires paid tier)', async () => {
      const { text } = await generateText({
        model: llms.google['gemini-2.5-pro-preview-06-05'],
        prompt: testPrompt,
      });

      expect(text.trim().toLowerCase()).toBe(expectedAnswer);
    }, 30000);
  });

  describe('Claude Models', () => {
    it('should work with claude-4-opus', async () => {
      const { text } = await generateText({
        model: llms.claude['claude-4-opus'],
        prompt: testPrompt,
      });

      expect(text.trim().toLowerCase()).toBe(expectedAnswer);
    }, 30000);

    it('should work with claude-4-sonnet', async () => {
      const { text } = await generateText({
        model: llms.claude['claude-4-sonnet'],
        prompt: testPrompt,
      });

      expect(text.trim().toLowerCase()).toBe(expectedAnswer);
    }, 30000);
  });

  describe('Structured Output Test', () => {
    it('should work with generateObject using claude-4-sonnet', async () => {
      const { generateObject } = await import('ai');
      const { z } = await import('zod');

      const schema = z.object({
        capital: z.string().describe('The capital city name in lowercase'),
        country: z.string().describe('The country name'),
      });

      const { object } = await generateObject({
        model: llms.claude['claude-4-sonnet'],
        schema,
        prompt:
          'What is the capital of France? Return the capital in lowercase and the country name.',
      });

      expect(object.capital).toBe('paris');
      expect(object.country.toLowerCase()).toContain('france');
    }, 30000);
  });
});
