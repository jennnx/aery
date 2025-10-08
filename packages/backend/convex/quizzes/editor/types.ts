import type { UIMessage } from 'ai';

export type EditorUIMessage = UIMessage<never, never, never>;

export type FieldEditTarget =
  | { kind: 'welcome'; field: 'title' | 'subtitle' | 'ctaLabel' }
  | { kind: 'question'; questionId: string; field: 'prompt' | 'hintText' }
  | { kind: 'option'; questionId: string; optionIndex: number; field: 'label' };

export type FieldEditQuestionContext = {
  prompt?: string;
  hintText?: string;
  optionLabels?: string[];
} | null;
