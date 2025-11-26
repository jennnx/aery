import type { QuizFlow } from '../components/quiz-flow-selection';

/**
 * Returns the initial user message to kick off the quiz creation flow.
 * This message is auto-sent on mount to let the AI generate the first response naturally.
 */
export function getInitialUserMessage(flow: QuizFlow): string {
  if (flow === 'hasIdea') {
    return 'I have a specific quiz idea I want to build.';
  }
  return 'I want to brainstorm quiz ideas. Help me figure out what would work best.';
}
