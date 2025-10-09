import type { UIMessage } from 'ai';

export type EditorUIMessage = UIMessage<never, never, never>;

// Context metadata sent with each message to scope the assistant's awareness
export type EditorContextPayload = {
  scope: 'current' | 'entire';
  tab: 'build' | 'design' | 'results' | 'leads';
  questionId?: string; // present when scope='current' and tab='build'|'design'
  welcome?: boolean; // true when scope='current' and viewing welcome screen
};

export type FieldEditTarget =
  | { kind: 'welcome'; field: 'title' | 'subtitle' | 'ctaLabel' }
  | { kind: 'question'; questionId: string; field: 'prompt' | 'hintText' }
  | { kind: 'option'; questionId: string; optionIndex: number; field: 'label' };

export type FieldEditQuestionContext = {
  prompt?: string;
  hintText?: string;
  optionLabels?: string[];
} | null;

// -----------------------
// Page-wide plan types
// -----------------------

export type QuestionPlan = {
  type?: 'single' | 'multi' | 'likert' | 'text' | 'number';
  prompt?: string;
  hintText?: string | null;
  required?: boolean;
  allowCustomInput?: boolean;
  optionsReplace?: string[];
  options?: Array<
    | { op: 'set'; index: number; label: string }
    | { op: 'insert'; index: number; label: string }
    | { op: 'remove'; index: number }
  >;
  multi?: { minSelections?: number; maxSelections?: number };
  likert?: {
    min?: number;
    max?: number;
    leftLabel?: string;
    rightLabel?: string;
  };
  text?: { minLength?: number; maxLength?: number };
  number?: { minValue?: number; maxValue?: number; integer?: boolean };
  images?: { clear?: boolean };
  rationale?: string;
};

export type WelcomePlan = {
  title?: string;
  subtitle?: string;
  ctaLabel?: string;
  rationale?: string;
};

export type PageEditPlan =
  | { kind: 'question'; questionId: string; changes: QuestionPlan }
  | { kind: 'welcome'; changes: WelcomePlan };
