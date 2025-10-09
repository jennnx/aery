import type { PageEditPlan } from '@aery/backend/types';
import { useQuizDraftStore } from '../hooks/use-quiz-draft-store';

/**
 * Apply a PageEditPlan to a quiz draft by mutating the store.
 * This function orchestrates all the individual store actions needed
 * to apply the changes specified in the plan.
 *
 * @param plan - The edit plan returned from the backend
 * @returns void
 */
export function applyPageEditPlan(plan: PageEditPlan): void {
  const actions = useQuizDraftStore.getState();

  if (plan.kind === 'question') {
    const qid = plan.questionId;
    const ch = plan.changes;

    // Apply type change first if present, as it may reset other fields
    if (ch.type) {
      actions.updateQuestionType(qid, ch.type);
    }

    // Apply prompt change
    if (typeof ch.prompt === 'string') {
      actions.updatePrompt(qid, ch.prompt);
    }

    // Apply hintText change (including removal)
    if (ch.hintText !== undefined) {
      actions.setHintText(qid, ch.hintText);
    }

    // Apply allowCustomInput flag
    if (typeof ch.allowCustomInput === 'boolean') {
      actions.setAllowCustomInput(qid, ch.allowCustomInput);
    }

    // Apply required flag
    if (typeof ch.required === 'boolean') {
      actions.setOptional(qid, !ch.required);
    }

    // Handle optionsReplace (full replacement of all options)
    if (Array.isArray(ch.optionsReplace)) {
      // Get current question to determine how many options to remove
      const draft = useQuizDraftStore.getState().draft;
      const question = draft?.Q?.find((q: { id: string }) => q.id === qid);
      const currentCount =
        question && (question.type === 'single' || question.type === 'multi')
          ? (question.options?.length ?? 0)
          : 0;

      // Remove all existing options (from end to beginning to avoid index shifts)
      for (let i = currentCount - 1; i >= 0; i--) {
        actions.removeOption(qid, i);
      }

      // Add all new options
      ch.optionsReplace.forEach((label: string) => {
        actions.addOption(qid, label);
      });
    }
    // Handle granular options operations (set/insert/remove)
    else if (Array.isArray(ch.options)) {
      // First, apply all insert operations (sorted by index ascending)
      ch.options
        .filter((op: { op: string }) => op.op === 'insert')
        .sort((a: { index: number }, b: { index: number }) => a.index - b.index)
        .forEach((op: { op: string; label?: string }) => {
          actions.addOption(qid, op.label);
        });

      // Second, apply all remove operations (sorted by index descending to avoid index shifts)
      ch.options
        .filter((op: { op: string }) => op.op === 'remove')
        .sort((a: { index: number }, b: { index: number }) => b.index - a.index)
        .forEach((op: { op: string; index: number }) => {
          actions.removeOption(qid, op.index);
        });

      // Finally, apply all set operations
      ch.options
        .filter((op: { op: string }) => op.op === 'set')
        .forEach((op: { op: string; index: number; label?: string }) => {
          actions.updateOptionLabel(qid, op.index, op.label ?? '');
        });
    }

    // Apply multi-select validation changes
    if (ch.multi) {
      if (typeof ch.multi.minSelections === 'number') {
        actions.setMinSelections(qid, ch.multi.minSelections);
      }
      if (typeof ch.multi.maxSelections === 'number') {
        actions.setMaxSelections(qid, ch.multi.maxSelections);
      }
    }

    // Apply likert validation changes
    if (ch.likert) {
      if (typeof ch.likert.min === 'number') {
        actions.setLikertMin(qid, ch.likert.min);
      }
      if (typeof ch.likert.max === 'number') {
        actions.setLikertMax(qid, ch.likert.max);
      }
      if (typeof ch.likert.leftLabel === 'string') {
        actions.setLikertLeftLabel(qid, ch.likert.leftLabel);
      }
      if (typeof ch.likert.rightLabel === 'string') {
        actions.setLikertRightLabel(qid, ch.likert.rightLabel);
      }
    }

    // Apply text validation changes
    if (ch.text) {
      if (typeof ch.text.minLength === 'number') {
        actions.setTextMinLength(qid, ch.text.minLength);
      }
      if (typeof ch.text.maxLength === 'number') {
        actions.setTextMaxLength(qid, ch.text.maxLength);
      }
    }

    // Apply number validation changes
    if (ch.number) {
      if (typeof ch.number.minValue === 'number') {
        actions.setNumberMinValue(qid, ch.number.minValue);
      }
      if (typeof ch.number.maxValue === 'number') {
        actions.setNumberMaxValue(qid, ch.number.maxValue);
      }
      if (typeof ch.number.integer === 'boolean') {
        actions.setNumberInteger(qid, ch.number.integer);
      }
    }
  }

  if (plan.kind === 'welcome') {
    const ch = plan.changes;

    // Apply welcome screen changes
    if (typeof ch.title === 'string') {
      actions.setWelcomeTitle(ch.title);
    }
    if (typeof ch.subtitle === 'string') {
      actions.setWelcomeSubtitle(ch.subtitle);
    }
    if (typeof ch.ctaLabel === 'string') {
      actions.setWelcomeCtaLabel(ch.ctaLabel);
    }
  }
}
