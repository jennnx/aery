import type { OpenRouterProviderOptions } from '@aery/ai';
import type { QuizDraftPayload } from '@aery/types';
import { QuizDraftPayloadSchema } from '@aery/types';
import { generateObject, tool } from 'ai';
import type { Operation } from 'fast-json-patch';
import stringify from 'fast-json-stable-stringify';
import { z } from 'zod';
import { internal } from '../../_generated/api';
import type { Id } from '../../_generated/dataModel';
import type { ActionCtx } from '../../_generated/server';
import { ai } from '../../lib/ai';
import { formatEntireQuizDraft } from './lib';
import { applyJSONPatch } from './read_write_tools';

// Tool name constants for use in http.ts to avoid hard-coding tool names
export const readEntireQuizToolName = 'readEntireQuiz' as const;
export const applyChangesToDraftPreviewToolName = 'applyChangesToDraftPreview' as const;
export const requestConfirmChangesFromUserToolName = 'requestConfirmChangesFromUser' as const;

/**
 * Create a server-side tool for reading the entire quiz draft payload.
 *
 * The tool automatically tracks what the LLM has seen via hash tracking in the chat's contextHashes.
 * Returns a human-readable formatted string of the entire quiz including metadata, questions, and config.
 * This is token-expensive and should be used sparingly - prefer granular read tools when possible.
 *
 * @param ctx - The Convex action context (from HTTP action)
 * @param chatId - The ID of the quiz editor chat session
 * @param quizId - The ID of the quiz to read
 * @returns A tool that can be added to the AI agent's toolset
 */
export function createReadEntireQuizTool(
  ctx: ActionCtx,
  chatId: Id<'quizEditChats'>,
  quizId: Id<'quizzes'>
) {
  return tool({
    description:
      'Read the entire quiz draft payload including all questions, configuration, and results. ' +
      'This returns a human-readable formatted representation of the complete quiz structure and automatically tracks what you have seen via hash tracking.',
    inputSchema: z.object({
      request: z.literal('read'),
    }),
    outputSchema: z.object({
      formatted: z
        .string()
        .describe(
          'Human-readable formatted string of the entire quiz including metadata, questions, welcome screen, results, and config'
        ),
      hash: z.string().describe('SHA-256 hash of the payload for change detection'),
    }),
    execute: async () => {
      // Fetch the payload
      const result = await ctx.runMutation(
        internal.quizzes.editor.read_write_tools.readEntireQuiz,
        {
          chatId,
          quizId,
        }
      );

      // Fetch quiz metadata (title, purpose)
      const quiz = await ctx.runQuery(internal.quizzes.editor.queries.getQuizForContext, {
        quizId,
      });

      if (!quiz) {
        throw new Error(`Quiz ${quizId} not found`);
      }

      // Format the entire payload into human-readable text
      const formatted = formatEntireQuizDraft(result.payload, {
        title: quiz.title,
        purpose: quiz.purpose,
      });

      return {
        formatted,
        hash: result.hash,
      };
    },
  });
}

/**
 * Zod schema for JSON Patch operations (RFC 6902)
 * Supports add, remove, replace, move, copy, and test operations
 */
const jsonPatchOperationSchema: z.ZodType<unknown> = z.discriminatedUnion('op', [
  z.object({
    op: z.literal('add'),
    path: z.string().describe('JSON Pointer path where to add the value'),
    value: z.unknown().describe('Value to add'),
  }),
  z.object({
    op: z.literal('remove'),
    path: z.string().describe('JSON Pointer path to remove'),
  }),
  z.object({
    op: z.literal('replace'),
    path: z.string().describe('JSON Pointer path to replace'),
    value: z.unknown().describe('New value'),
  }),
  z.object({
    op: z.literal('move'),
    from: z.string().describe('JSON Pointer path to move from'),
    path: z.string().describe('JSON Pointer path to move to'),
  }),
  z.object({
    op: z.literal('copy'),
    from: z.string().describe('JSON Pointer path to copy from'),
    path: z.string().describe('JSON Pointer path to copy to'),
  }),
  z.object({
    op: z.literal('test'),
    path: z.string().describe('JSON Pointer path to test'),
    value: z.unknown().describe('Expected value'),
  }),
]);

const jsonPatchSchema = z.object({
  patch: z
    .array(jsonPatchOperationSchema)
    .describe('Array of JSON Patch operations to apply to the quiz draft'),
});

/**
 * Static system prompt for translating plain English changes into JSON Patch operations.
 * The actual draft JSON and change requests will be provided at call time.
 */
const patchGenerationSystemPrompt = `You are a JSON Patch generator for quiz drafts. Your task is to translate plain English change requests into valid JSON Patch operations (RFC 6902).

<task>
You will be given:
1. A JSON object describing the current state of the quiz draft
2. A set of desired changes described in plain English

Your job is to analyze the current quiz structure, understand the requested changes, and generate a valid JSON Patch that will transform the current state into the desired state.
</task>

<quiz_structure>
Quiz drafts have the following structure:
- Q: Array of question objects (ordered list of questions)
- C: Configuration object (welcome screen, theme, branding, etc.)
- results: Results configuration (prompt, links, images, etc.)

Question objects contain:
- id: Unique identifier (string, preserve unless explicitly changing)
- type: Question type (single, multi, likert, text, number)
- prompt: The question text
- hintText: Optional help text (can be null to remove)
- required: Boolean indicating if question must be answered
- allowCustomInput: Boolean for single/multi types (adds "Other" option)
- options: Array of option objects (for single/multi types only)
  - id: Unique identifier (string, preserve unless explicitly changing)
  - label: Display text for the option
- validation: Type-specific validation rules (multi, likert, text, number)

Configuration (C) contains:
- welcome: Welcome screen settings (title, subtitle, ctaLabel, image)
- theme: Visual theme settings
- businessLogo, assistantLogo: Logo configurations
- showProgress: Boolean for progress indicator
- displayAeryLogo: Boolean for Aery branding
</quiz_structure>

<output>
Return a JSON object with a "patch" field containing an array of JSON Patch operations.
Preserve question IDs and option IDs unless explicitly changing them. 

When adding new questions or options that require new IDs, use the placeholder "{{id}}" (exactly as written, with double curly braces) instead of generating an ID yourself. The system will automatically replace these placeholders with secure unique identifiers.
</output>`;

/**
 * Build the user prompt for patch generation with the draft JSON and change requests.
 */
function buildPatchGenerationPrompt(draft: QuizDraftPayload, changes: string): string {
  const draftJson = JSON.stringify(draft, null, 2);

  return `<current_quiz_draft>
${draftJson}
</current_quiz_draft>

<requested_changes>
${changes}
</requested_changes>

Generate the JSON Patch operations needed to apply these changes to the quiz draft.

REMEMBER: For any new questions or options that need IDs, use "{{id}}" (exactly as written with double curly braces) as a placeholder. Do NOT generate IDs yourself.`;
}

/**
 * Replace {{id}} placeholders in a value with UUIDs.
 * Uses fast-json-stable-stringify + string replace + parse for robust handling of deeply nested structures.
 */
function replaceIdPlaceholders(value: unknown): unknown {
  // Stringify the value to a JSON string using stable stringify for consistent ordering
  const jsonString = stringify(value);

  // Replace all occurrences of "{{id}}" (as a JSON string value) with new UUIDs
  // Using a replace function to generate a new UUID for each occurrence
  const replaced = jsonString.replace(/"\{\{id\}\}"/g, () => `"${crypto.randomUUID()}"`);

  // Parse back to the original structure
  return JSON.parse(replaced);
}

/**
 * Replace {{id}} placeholders in JSON Patch operations with UUIDs.
 */
function replaceIdPlaceholdersInPatch(patch: Operation[]): Operation[] {
  return patch.map(operation => {
    // For operations with a 'value' field (add, replace), replace placeholders in the value
    if ('value' in operation && operation.value !== undefined) {
      return {
        ...operation,
        value: replaceIdPlaceholders(operation.value),
      };
    }
    return operation;
  });
}

/**
 * Create a server-side tool for previewing changes to a quiz draft.
 *
 * The tool uses an LLM to translate plain English change requests into JSON Patch operations,
 * then applies those patches to the draft and validates the result. The changes are stored
 * as a preview/suggestion and require user confirmation before being applied.
 *
 * @param ctx - The Convex action context (from HTTP action)
 * @param draft - The current quiz draft payload to modify
 * @param quizId - The ID of the quiz this draft belongs to
 * @returns A tool that can be added to the AI agent's toolset
 */
export function createApplyChangesToDraftPreviewTool(
  ctx: ActionCtx,
  draft: QuizDraftPayload,
  quizId: Id<'quizzes'>
) {
  return tool({
    description:
      'Preview changes to the quiz draft by describing what you want to modify in plain English. ' +
      'The tool will translate your request into JSON Patch operations and apply them to create a preview. ' +
      'Returns a preview of the patched draft or an error if the changes are invalid. ' +
      'You must request user confirmation before these changes are actually applied.',
    inputSchema: z.object({
      changes: z
        .string()
        .describe(
          'A clear, unambiguous description of the changes you want to make to the quiz draft. ' +
            'Be specific about what fields to modify, which questions to update, etc.'
        ),
    }),
    outputSchema: z.object({
      ok: z.boolean().describe('Whether the patch was applied successfully'),
      key: z
        .string()
        .optional()
        .describe('Cache key (suggestion ID) for the patched draft (only present if ok is true)'),
      result: z
        .unknown()
        .optional()
        .describe(
          'The patched quiz draft payload for review (only present if ok is true). Review this to ensure the changes are correct before requesting user confirmation.'
        ),
      error: z
        .string()
        .optional()
        .describe('Error message describing what went wrong (only present if ok is false)'),
    }),
    execute: async ({ changes }) => {
      // Step 1: Generate JSON Patch operations from the change description
      let patchGenerationResult: { object: { patch: Operation[] } };
      try {
        patchGenerationResult = await generateObject({
          model: ai.defaultModel(),
          system: patchGenerationSystemPrompt,
          prompt: buildPatchGenerationPrompt(draft, changes),
          schema: jsonPatchSchema,
          providerOptions: {
            openrouter: {
              user: 'system',
              reasoning: {
                enabled: true,
                effort: 'medium',
              },
            } satisfies OpenRouterProviderOptions,
          },
        });
      } catch (error) {
        return {
          ok: false,
          error: `Failed to generate JSON Patch operations: ${error instanceof Error ? error.message : String(error)}`,
        };
      }

      // Step 1.5: Replace {{id}} placeholders with UUIDs
      const patchWithIds = replaceIdPlaceholdersInPatch(patchGenerationResult.object.patch);

      // Step 2: Apply the patch and validate the result
      const patchResult = applyJSONPatch(patchWithIds, draft, QuizDraftPayloadSchema);

      if (!patchResult.ok) {
        return {
          ok: false,
          error: patchResult.error,
        };
      }

      // Step 3: Store the result in cache and get the key
      const suggestionId = await ctx.runMutation(
        internal.quizzes.editor.drafts.saveDraftSuggestion,
        {
          draft: patchResult.result,
          quizId,
        }
      );

      if (!suggestionId.ok) {
        return {
          ok: false,
          error: `Failed to cache draft suggestion: ${suggestionId.error}`,
        };
      }

      // Use the suggestion ID as the cache key (convert to string)
      const key = suggestionId.suggestionId;

      return {
        ok: true,
        key,
        result: patchResult.result,
      };
    },
  });
}

/**
 * Client-side tool for requesting user confirmation of changes.
 * This tool does not have an execute function - it will be handled on the client.
 */
export const requestConfirmChangesFromUser = tool({
  description:
    'Request confirmation from the user before applying changes to the quiz draft. ' +
    'When the user approves, the changes will automatically apply. ' +
    'The response includes an "applied" field indicating whether the changes were successfully applied (true) or if an error occurred (false). ' +
    'If applied is true, end your turn without further messages or provide a brief, helpful acknowledgment.',
  inputSchema: z.object({
    changes: z
      .array(z.string())
      .describe('Array of concise, human-readable descriptions of changes made to the draft'),
    key: z.string().describe('Cache key for the patched draft that should be applied'),
  }),
  outputSchema: z.object({
    approved: z.boolean().describe('Whether the user approved the changes'),
    applied: z
      .boolean()
      .describe(
        'Whether the changes were successfully applied. True if user approved and changes auto-applied correctly, false if user rejected or an error occurred during application.'
      ),
    error: z.string().optional().describe('Error message if applied is false due to an error'),
    key: z.string().optional().describe('Cache key for the patched draft that should be applied'),
  }),
});
