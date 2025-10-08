import type { Question } from '@aery/types';
import { BarChart3, CheckSquare, Hash, Type as TypeIcon } from 'lucide-react';
import type { ComponentType } from 'react';

// Derive UI-facing type from source-of-truth Question type
type BackendQuestionType = Question['type'];
export type UIQuestionType =
  | Exclude<BackendQuestionType, 'single' | 'multi'>
  | 'choice';

export type UIQuestionTypeOption = {
  value: UIQuestionType;
  label: string;
  icon: ComponentType<{ className?: string }>;
  iconClass: string;
};

export const UI_QUESTION_TYPE_OPTIONS: Array<UIQuestionTypeOption> = [
  {
    value: 'choice',
    label: 'Multiple Choice',
    icon: CheckSquare,
    iconClass: 'text-sky-500',
  },
  {
    value: 'likert',
    label: 'Number Scale',
    icon: BarChart3,
    iconClass: 'text-amber-500',
  },
  {
    value: 'text',
    label: 'Text',
    icon: TypeIcon,
    iconClass: 'text-violet-500',
  },
  {
    value: 'number',
    label: 'Number',
    icon: Hash,
    iconClass: 'text-emerald-500',
  },
];

export function getUIOptionByValue(
  value: UIQuestionType
): UIQuestionTypeOption {
  const found = UI_QUESTION_TYPE_OPTIONS.find(o => o.value === value);
  if (!UI_QUESTION_TYPE_OPTIONS.length) {
    throw new Error('UI_QUESTION_TYPE_OPTIONS array cannot be empty');
  }
  const [first] = UI_QUESTION_TYPE_OPTIONS;
  return found ?? first!;
}

export function coerceToUIValue(value: BackendQuestionType): UIQuestionType {
  if (value === 'single' || value === 'multi') return 'choice';
  return value;
}
