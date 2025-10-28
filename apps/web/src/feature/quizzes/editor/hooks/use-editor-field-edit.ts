import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
import { useAction } from 'convex/react';

export type FieldEditTarget =
  | { kind: 'welcome'; field: 'title' | 'subtitle' | 'ctaLabel' }
  | { kind: 'question'; questionId: string; field: 'prompt' | 'hintText' }
  | { kind: 'option'; questionId: string; optionIndex: number; field: 'label' };

export type GenerateFieldEditArgs = {
  businessProfileId: Id<'businessProfiles'>;
  quizId: Id<'quizzes'>;
  target: FieldEditTarget;
  currentValue: string;
  instruction: string;
};

export type GenerateFieldEditResult =
  | { ok: true; value: string }
  | { ok: false; code: string; message?: string };

export function useEditorFieldEdit() {
  const action = useAction(api.quizzes.editor.actions.generateFieldEditSuggestion);

  return async (args: GenerateFieldEditArgs): Promise<GenerateFieldEditResult> =>
    await action({ ...args, idempotencyKey: crypto.randomUUID() });
}
