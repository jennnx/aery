/**
 * Helper functions for quiz generation.
 * Extracted from actions.ts to improve single responsibility and testability.
 */

import type { OpenRouterProviderOptions } from '@aery/ai';
import type { QuestionDraft } from '@aery/types';
import {
  LLMQuestionSchema,
  RESULT_PROMPT_MAX_LENGTH,
  type ResultsLink,
  WelcomeScreenBaseSchema,
  WelcomeScreenReleaseSchema,
} from '@aery/types';
import { generateObject } from 'ai';
import { z } from 'zod';
import { ai } from '../lib/ai';
import { env } from '../lib/env';
import { assignQuestionAndOptionIds } from './assign_ids';
import { convertLLMQuestionsToDraft } from './llm_to_draft';
import {
  buildOutputInstructionsPrompt,
  buildWelcomeScreenPrompt,
  quizGenerationSystemPrompt,
} from './prompts';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

/**
 * Business profile data needed for quiz generation
 */
export type BusinessProfileData = {
  summary: string;
  research: string;
};

/**
 * Parameters for quiz generation
 */
export type QuizGenerationParams = {
  title: string;
  purpose: string;
  businessSummary: string;
  businessResearch: string;
};

/**
 * Result of welcome screen generation
 */
export type WelcomeGenerationResult = {
  welcome: z.infer<typeof WelcomeScreenReleaseSchema>;
  imageSearchTerm: string;
};

/**
 * Pexels API response schema for runtime validation
 */
const PexelsPhotoSchema = z.object({
  src: z
    .object({
      large2x: z.string().optional(),
      landscape: z.string().optional(),
      portrait: z.string().optional(),
    })
    .optional(),
});

const PexelsSearchResponseSchema = z.object({
  photos: z.array(PexelsPhotoSchema).optional(),
});

// ============================================================================
// BUSINESS PROFILE VALIDATION
// ============================================================================

/**
 * Validates that business profile has required data for quiz generation.
 * Throws descriptive errors if validation fails.
 *
 * @param profile - Business profile data with potentially optional fields
 * @returns Validated profile with required fields guaranteed to exist
 * @throws Error if profile is missing or has invalid summary/research
 */
export function validateBusinessProfile(
  profile: { summary?: string; research?: string } | null | undefined
): BusinessProfileData {
  if (!profile) {
    throw new Error('Business profile not found');
  }

  const summary = profile.summary;
  const research = profile.research;

  if (!summary || summary.trim().length === 0) {
    throw new Error('Business summary unavailable. Complete profiling first.');
  }

  if (!research || research.trim().length === 0) {
    throw new Error('Business research unavailable. Complete profiling first.');
  }

  return {
    summary,
    research,
  };
}

// ============================================================================
// QUESTION GENERATION
// ============================================================================

/**
 * Generates quiz questions from a prompt using LLM.
 * Validates and assigns IDs to all questions and options.
 *
 * @param rawPrompt - The prompt to send to the LLM
 * @returns Array of questions with assigned IDs
 * @throws Error if LLM generation fails or conversion fails
 */
export async function generateQuestionsFromPrompt(
  rawPrompt: string
): Promise<Array<QuestionDraft>> {
  const QuizGenerationSchema = z.object({
    questions: z.array(LLMQuestionSchema),
  });

  type QuizGeneration = z.infer<typeof QuizGenerationSchema>;

  const { object } = await generateObject({
    model: ai.defaultModel(),
    system: quizGenerationSystemPrompt,
    prompt: rawPrompt,
    schema: QuizGenerationSchema,
  });

  // Type inference from Zod schema ensures type safety
  const typedObject: QuizGeneration = object;
  const conversion = convertLLMQuestionsToDraft(typedObject.questions);

  if (!conversion.ok) {
    throw new Error(`Failed to convert LLM questions: ${conversion.errors.join(', ')}`);
  }

  return assignQuestionAndOptionIds(conversion.questions);
}

// ============================================================================
// WELCOME SCREEN GENERATION
// ============================================================================

/**
 * Schema for LLM-generated welcome screen data
 */
const llmWelcomeSchema = z.object({
  welcome: WelcomeScreenBaseSchema.pick({
    ctaLabel: true,
    title: true,
    subtitle: true,
    layout: true,
  }),
  imageSearchTerm: z.string().trim().min(1).max(100),
});

/**
 * Generates a welcome screen using LLM based on quiz metadata.
 *
 * @param params - Quiz title, purpose, business summary, and optional user requests
 * @returns Welcome screen config and image search term
 * @throws Error if LLM generation fails or validation fails
 */
export async function generateWelcomeScreen(params: {
  title: string;
  purpose: string;
  businessSummary: string;
  userRequests?: string;
}): Promise<WelcomeGenerationResult> {
  const prompt = buildWelcomeScreenPrompt(params);

  const { object } = await generateObject({
    model: ai.model('GEMINI_3_PRO'),
    prompt,
    schema: llmWelcomeSchema,
    providerOptions: {
      openrouter: {
        reasoning: {
          effort: 'low',
          enabled: true,
        },
      } satisfies OpenRouterProviderOptions,
    },
  });

  const parsed = llmWelcomeSchema.parse(object);

  const welcome = WelcomeScreenReleaseSchema.parse({
    ...parsed.welcome,
    enabled: true,
    layout: parsed.welcome.layout ?? 'simple',
  } satisfies z.infer<typeof WelcomeScreenReleaseSchema>);

  return {
    welcome,
    imageSearchTerm: parsed.imageSearchTerm,
  };
}

// ============================================================================
// OUTPUT INSTRUCTIONS GENERATION
// ============================================================================

/**
 * Generates default Output instructions using LLM.
 * These instructions describe what kind of results report the runtime LLM
 * should generate for quiz takers (structure, focus, tone).
 *
 * @param params - Quiz title, purpose, business research, and optional user requests
 * @returns Generated outputInstructions string
 * @throws Error if LLM generation fails
 */
export async function generateOutputInstructions(params: {
  title: string;
  purpose: string;
  businessResearch: string;
  userRequests?: string;
}): Promise<string> {
  const prompt = buildOutputInstructionsPrompt(params);

  const { object } = await generateObject({
    model: ai.model('GEMINI_3_PRO'),
    prompt,
    schema: z.object({
      outputInstructions: z.string().max(RESULT_PROMPT_MAX_LENGTH),
    }),
    providerOptions: {
      openrouter: {
        reasoning: {
          effort: 'low',
          enabled: true,
        },
      } satisfies OpenRouterProviderOptions,
    },
  });

  return object.outputInstructions;
}

// ============================================================================
// IMAGE FETCHING
// ============================================================================

/**
 * Fetches a landscape image from Pexels API based on search term.
 * Returns null if fetch fails or no suitable image is found.
 *
 * @param searchTerm - Search query for Pexels API
 * @returns Image URL or null if not found
 */
export async function fetchPexelsImage(
  searchTerm: string,
  orientation: 'landscape' | 'portrait' = 'landscape'
): Promise<string | null> {
  const query = searchTerm.trim().slice(0, 80);
  if (!query) {
    return null;
  }

  try {
    const response = await fetch(
      `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=1&orientation=${orientation}`,
      {
        headers: {
          Authorization: env.PEXELS_API_KEY,
        },
      }
    );

    if (!response.ok) {
      return null;
    }

    const data = PexelsSearchResponseSchema.parse(await response.json());
    const photo = data.photos?.[0];

    if (orientation === 'portrait') {
      return photo?.src?.portrait ?? photo?.src?.large2x ?? null;
    }
    return photo?.src?.large2x ?? photo?.src?.landscape ?? null;
  } catch {
    // Silently fail - image is optional
    return null;
  }
}

/**
 * Attempts to add a Pexels image to a welcome screen config.
 * Returns the welcome screen unchanged if image fetch fails.
 *
 * @param welcome - The welcome screen config to augment
 * @param imageSearchTerm - Search term for Pexels API
 * @returns Welcome screen with image added if successful
 */
export async function addPexelsImageToWelcome(
  welcome: z.infer<typeof WelcomeScreenReleaseSchema>,
  imageSearchTerm: string
): Promise<z.infer<typeof WelcomeScreenReleaseSchema>> {
  // Skip if welcome already has an image
  if (welcome.image) {
    return welcome;
  }

  const orientation = welcome.layout === 'split-image' ? 'portrait' : 'landscape';
  const imageUrl = await fetchPexelsImage(imageSearchTerm, orientation);

  if (!imageUrl) {
    return welcome;
  }

  return {
    ...welcome,
    image: {
      url: imageUrl,
    },
  };
}

// ============================================================================
// Pre-populate Links array
// ============================================================================
/**
 * Generates links array for quiz results.
 * Only includes business homepage link if websiteUrl is provided.
 *
 * @param businessName - The name of the business
 * @param websiteUrl - Optional website URL for the business
 * @returns Array with homepage link if websiteUrl exists, otherwise empty array
 */
export function generateLinksArray(
  businessName: string,
  websiteUrl?: string | null
): ResultsLink[] {
  if (!websiteUrl || websiteUrl.trim() === '') {
    return [];
  }

  return [
    {
      id: crypto.randomUUID(),
      url: websiteUrl.trim(),
      description: `${businessName}'s homepage`,
    },
  ];
}
