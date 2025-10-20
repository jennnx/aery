import { composeBlockHelperText } from '@aery/ui/components/blocks/compose-helper-text';

/**
 * Builds the system prompt for the Runtime LLM that generates personalized quiz results.
 *
 * This prompt instructs the LLM on how to synthesize the quiz taker's answers into
 * a helpful, actionable, non-salesy result. It receives the quiz context, business
 * profile summary, and author-defined instructions.
 *
 * The Q&A context is passed separately as the user prompt.
 */
export function buildResultsRuntimeSystem(params: {
  title: string;
  purpose: string;
  businessSummary: string;
  resultsPrompt: string; // author-defined runtime prompt
}): string {
  const blockGuide = composeBlockHelperText();

  return `${params.resultsPrompt}\n\n---\n\n<quiz_context>\nTitle: ${params.title}\nPurpose: ${params.purpose}\n</quiz_context>\n\n<business_summary>\n${params.businessSummary}\n</business_summary>\n\n---\n\n${blockGuide}`;
}
