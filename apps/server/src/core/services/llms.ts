import { createAnthropic } from '@ai-sdk/anthropic';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { createOpenAI } from '@ai-sdk/openai';
import type { LanguageModelV1 } from '@ai-sdk/provider';
import type { loadEnv } from '../infrastructure/env';

/**
 * Unfortunately, we need to type this interface manually.
 * Since LLM Bindings are attached to the app instance, its *types* get bundled
 * up with the RPC Client. However, our build process can't correctly infer the
 * types of the LLM Bindings, so we need to manually type this interface.
 */
interface LLMCollection {
  openai: {
    'o4-mini': LanguageModelV1;
    o3: LanguageModelV1;
    'gpt-4.1-mini': LanguageModelV1;
  };
  google: {
    'gemini-2.0-flash-lite': LanguageModelV1;
    'gemini-2.0-flash': LanguageModelV1;
    'gemini-2.5-flash-preview-05-20': LanguageModelV1;
    'gemini-2.5-pro-preview-06-05': LanguageModelV1;
    'gemini-2.5-flash-lite-preview-06-17': LanguageModelV1;
  };
  claude: {
    'claude-4-opus': LanguageModelV1;
    'claude-4-sonnet': LanguageModelV1;
  };
}

export function createLLMs(env: ReturnType<typeof loadEnv>): LLMCollection {
  // Create provider instances with API keys
  const openaiProvider = createOpenAI({
    apiKey: env.OPENAI_API_KEY,
  });

  const googleProvider = createGoogleGenerativeAI({
    apiKey: env.GEMINI_API_KEY,
  });

  const anthropicProvider = createAnthropic({
    apiKey: env.ANTHROPIC_API_KEY,
  });

  return {
    openai: {
      'o4-mini': openaiProvider('o4-mini', { reasoningEffort: 'high' }),
      o3: openaiProvider('o3', { reasoningEffort: 'high' }),
      'gpt-4.1-mini': openaiProvider('gpt-4.1-mini'),
    },
    google: {
      'gemini-2.0-flash-lite': googleProvider('gemini-2.0-flash-lite'),
      'gemini-2.0-flash': googleProvider('gemini-2.0-flash'),
      'gemini-2.5-flash-preview-05-20': googleProvider(
        'gemini-2.5-flash-preview-05-20'
      ),
      'gemini-2.5-pro-preview-06-05': googleProvider(
        'gemini-2.5-pro-preview-06-05'
      ),
      'gemini-2.5-flash-lite-preview-06-17': googleProvider(
        'gemini-2.5-flash-lite-preview-06-17'
      ),
    },
    claude: {
      'claude-4-opus': anthropicProvider('claude-4-opus-20250514'),
      'claude-4-sonnet': anthropicProvider('claude-4-sonnet-20250514'),
    },
  };
}

export type LLMs = LLMCollection;
