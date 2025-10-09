import type { EditorContextPayload } from '@aery/backend/types';
import { useContextScope } from '../hooks/use-context-scope';
import { useEditorStore } from '../hooks/use-editor-store';

/**
 * Build the context payload to send with each chat message.
 * This tells the backend what scope and selection state the user is in,
 * so it can inject the appropriate context for the LLM.
 */
export function buildContext(): EditorContextPayload {
  const scopeMode = useContextScope.getState().contextScope;
  const tab = useEditorStore.getState().activeTab;
  const questionId = useEditorStore.getState().selectedQuestionId;
  const welcome = useEditorStore.getState().selectedWelcome;

  // Handle 'entire' scope - always returns { scope: 'all' }
  if (scopeMode === 'entire') {
    return { scope: 'all' };
  }

  // Handle 'current' scope based on active tab and selection state
  if (tab === 'build' || tab === 'design') {
    // Prioritize welcome over questionId if both are set
    if (welcome) {
      return { scope: 'welcome' };
    }
    if (questionId) {
      return { scope: 'question', questionId };
    }
  }

  if (tab === 'results') {
    return { scope: 'results' };
  }

  if (tab === 'leads') {
    return { scope: 'leads' };
  }

  // Fallback to 'all' if unclear (e.g., nothing selected in build/design tab)
  return { scope: 'all' };
}
