import type { EditorContextPayload } from '@aery/backend/types';
import { useContextScope } from '../hooks/use-context-scope';
import { useEditorStore } from '../hooks/use-editor-store';

/**
 * Build the context payload to send with each chat message.
 * This tells the backend what scope and selection state the user is in,
 * so it can inject the appropriate context for the LLM.
 */
export function buildContext(): EditorContextPayload {
  const scope = useContextScope.getState().contextScope;
  const tab = useEditorStore.getState().activeTab;
  const questionId = useEditorStore.getState().selectedQuestionId;
  const welcome = useEditorStore.getState().selectedWelcome;

  return {
    scope,
    tab,
    questionId: questionId ?? undefined,
    welcome: welcome || undefined,
  };
}
