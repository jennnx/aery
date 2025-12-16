import type { ImageVariant, QuestionDraft, TextFormat } from '@aery/types';
import type {
  SliceGet,
  SliceSet,
  SliceStoreBase,
} from '@/feature/quizzes/editor/hooks/quiz-draft-shared';
import { mutateDraft } from '@/feature/quizzes/editor/hooks/quiz-draft-shared';
import type { NumberValidation, TextValidation } from '@/lib/quiz-question-utils';
import {
  createDefaultQuestion,
  isLikert,
  isMulti,
  isNumber,
  isSingle,
  isText,
} from '@/lib/quiz-question-utils';

// (avoid importing the store itself here to prevent circular dependencies)

/**
 * Recalculate and clamp the validation block for a multi-select question.
 * Ensures the following invariants hold:
 *   0 ≤ minSelections ≤ maxSelections ≤ number of options.
 * When the question has zero options both bounds resolve to 0.
 * Optional overrides allow callers to request a new min or max before
 * clamping (used when the user edits one of the fields directly).
 */
function normalizeMultiValidation(
  q: Extract<QuestionDraft, { type: 'multi' }>,
  overrides: { min?: number; max?: number } = {}
): void {
  const cap = q.options.length;
  const rawMin = overrides.min ?? q.validation?.minSelections ?? 0;
  const rawMax = overrides.max ?? q.validation?.maxSelections ?? cap;

  const max = cap === 0 ? 0 : Math.max(1, Math.min(Math.floor(rawMax), cap));
  const min = Math.max(0, Math.min(Math.floor(rawMin), max));

  q.validation = { ...q.validation, minSelections: min, maxSelections: max };
}

/**
 * Public actions for the Questions slice. Keep names stable; UI relies on them.
 */
export type QuestionsSliceActions = {
  addQuestion: (kind: 'single' | 'multi' | 'likert' | 'text' | 'number') => string | null;
  removeQuestion: (questionId: string) => string | null;
  reorderQuestions: (sourceIndex: number, destinationIndex: number) => void;
  updatePrompt: (questionId: string, prompt: string) => void;
  setOptional: (questionId: string, optional: boolean) => void;
  setAllowCustomInput: (questionId: string, allow: boolean) => void;
  setHintText: (questionId: string, hintText: string | null) => void;
  setQuestionImages: (questionId: string, images: Array<ImageVariant> | null) => void;
  updateQuestionType: (
    questionId: string,
    target: 'single' | 'multi' | 'likert' | 'text' | 'number',
    options?: { multiple?: boolean }
  ) => void;
  addOption: (questionId: string, label?: string) => void;
  removeOption: (questionId: string, index: number) => void;
  updateOptionLabel: (questionId: string, index: number, label: string) => void;
  setMinSelections: (questionId: string, value: number) => void;
  setMaxSelections: (questionId: string, value: number) => void;
  setLikertMin: (questionId: string, value: number) => void;
  setLikertMax: (questionId: string, value: number) => void;
  setLikertLeftLabel: (questionId: string, label: string) => void;
  setLikertRightLabel: (questionId: string, label: string) => void;
  setTextFormat: (questionId: string, format: TextFormat) => void;
  setTextMinLength: (questionId: string, value: number) => void;
  setTextMaxLength: (questionId: string, value: number) => void;
  setTextPattern: (questionId: string, pattern: string | undefined) => void;
  setNumberMinValue: (questionId: string, value: number | undefined) => void;
  setNumberMaxValue: (questionId: string, value: number | undefined) => void;
  setNumberInteger: (questionId: string, integer: boolean) => void;
};

/**
 * Factory that builds the Questions slice using the provided set/get from the bound store.
 * Uses Immer via the bound store and shared helpers for consistent mutation flags.
 */
export const createQuestionsSlice = <
  TState extends SliceStoreBase & {
    draft: (SliceStoreBase['draft'] & { Q?: Array<QuestionDraft> }) | null;
  },
>(
  set: SliceSet<TState>,
  get: SliceGet<TState>
): QuestionsSliceActions => {
  // Local helper to mutate a specific question using the slice's set/get
  const withQuestion = (questionId: string, fn: (q: QuestionDraft) => void): void => {
    mutateDraft(set, (_state, draft) => {
      const q = (draft.Q ?? []).find((x: QuestionDraft) => x.id === questionId);
      if (!q) return;
      fn(q);
    });
  };

  const withSingleOrMulti = (
    questionId: string,
    fn: (q: Extract<QuestionDraft, { type: 'single' | 'multi' }>) => void
  ): void => {
    const d = get().draft;
    const q = (d?.Q ?? []).find((x: QuestionDraft) => x.id === questionId);
    if (!(q && (isSingle(q) || isMulti(q)))) return;
    withQuestion(questionId, q2 => fn(q2 as Extract<QuestionDraft, { type: 'single' | 'multi' }>));
  };

  return {
    addQuestion: kind => {
      if (!get().draft) return null;
      const id = crypto.randomUUID();
      mutateDraft(set, (_state, draft) => {
        draft.Q = [...(draft.Q ?? []), createDefaultQuestion(kind, id)];
      });
      return id;
    },

    removeQuestion: questionId => {
      let removedId: string | null = null;
      mutateDraft(set, (_state, draft) => {
        const list = draft.Q ?? [];
        const questionExists = list.some(q => q.id === questionId);
        if (questionExists) {
          removedId = questionId;
          draft.Q = list.filter(q => q.id !== questionId);
        }
      });
      return removedId;
    },

    reorderQuestions: (sourceIndex, destinationIndex) => {
      mutateDraft(set, (_state, draft) => {
        const list = Array.from(draft.Q ?? []);
        const [removed] = list.splice(sourceIndex, 1);
        if (!removed) return;
        list.splice(destinationIndex, 0, removed);
        draft.Q = list;
      });
    },

    updatePrompt: (questionId, prompt) => {
      withQuestion(questionId, q => {
        q.prompt = prompt;
      });
    },

    setOptional: (questionId, optional) => {
      withQuestion(questionId, q => {
        q.required = !optional;
      });
    },

    setHintText: (questionId, hintText) => {
      withQuestion(questionId, q => {
        q.hintText = hintText ?? undefined;
      });
    },

    setQuestionImages: (questionId, images) => {
      withQuestion(questionId, q => {
        if (images === null) {
          delete q.images;
          return;
        }

        if (images.length === 0) {
          delete q.images;
          return;
        }

        const role = images[0]?.role;

        if (role === 'single') {
          if (images.length !== 1) return;
          q.images = images;
          return;
        }

        if (role === 'grid') {
          // Allow partial 1-4 images for grid, tracked by slotIndex
          const valid = images.filter(img => img.role === 'grid');
          if (valid.length < 1 || valid.length > 4) return;
          // sort by slotIndex for consistency
          valid.sort((a, b) => (a.slotIndex ?? 0) - (b.slotIndex ?? 0));
          q.images = valid as unknown as Array<ImageVariant>;
          return;
        }
      });
    },

    setAllowCustomInput: (questionId, allow) => {
      withQuestion(questionId, q => {
        if (isSingle(q) || isMulti(q)) {
          q.allowCustomInput = allow;
        }
      });
    },

    updateQuestionType: (questionId, target, opts) => {
      mutateDraft(set, (_state, draft) => {
        const idx = (draft.Q ?? []).findIndex(q => q.id === questionId);
        if (idx < 0) return;
        const q = (draft.Q ?? [])[idx];

        if (!q) return;

        const carry = {
          id: q.id,
          prompt: q.prompt,
          hintText: q.hintText,
          required: q.required,
        } as const;

        if (target === 'single' || target === 'multi') {
          const existingOptions: Array<{
            id: string;
            label: string;
          }> =
            isSingle(q) || isMulti(q)
              ? q.options.map(o => ({
                  id: o.id,
                  label: o.label,
                }))
              : [
                  { id: crypto.randomUUID(), label: 'Option 1' },
                  { id: crypto.randomUUID(), label: 'Option 2' },
                ];
          if (target === 'multi' || opts?.multiple) {
            const cap = existingOptions.length;
            const maxSelections = cap === 0 ? 0 : Math.max(1, Math.min(cap, 2));
            (draft.Q ?? [])[idx] = {
              ...carry,
              type: 'multi',
              validation: { minSelections: 0, maxSelections },
              allowCustomInput: q.allowCustomInput ?? false,
              options: existingOptions,
            };
          } else {
            (draft.Q ?? [])[idx] = {
              ...carry,
              type: 'single',
              allowCustomInput: q.allowCustomInput ?? false,
              options: existingOptions,
            };
          }
        } else if (target === 'likert') {
          (draft.Q ?? [])[idx] = {
            ...carry,
            type: 'likert',
            validation: { min: 1, max: 5 },
            allowCustomInput: false,
            leftLabel: 'Strongly Disagree',
            rightLabel: 'Strongly Agree',
          };
        } else if (target === 'text') {
          (draft.Q ?? [])[idx] = {
            ...carry,
            type: 'text',
            validation: { minLength: 0, maxLength: 280 },
            allowCustomInput: true,
          };
        } else if (target === 'number') {
          (draft.Q ?? [])[idx] = {
            ...carry,
            type: 'number',
            validation: { minValue: 0, maxValue: 100, integer: false },
            allowCustomInput: true,
          };
        }
      });
    },

    addOption: (questionId, label = 'Option') => {
      withSingleOrMulti(questionId, q => {
        const optId = crypto.randomUUID();
        q.options = [...q.options, { id: optId, label }];
        if (isMulti(q)) {
          normalizeMultiValidation(q);
        }
      });
    },

    removeOption: (questionId, index) => {
      withSingleOrMulti(questionId, q => {
        q.options = q.options.filter((_, i) => i !== index);
        if (isMulti(q)) {
          normalizeMultiValidation(q);
        }
      });
    },

    updateOptionLabel: (questionId, index, label) => {
      withSingleOrMulti(questionId, q => {
        q.options = q.options.map((o, i) => (i === index ? { ...o, label } : o));
      });
    },

    setMinSelections: (questionId, value) => {
      withQuestion(questionId, q => {
        if (!isMulti(q)) return;
        normalizeMultiValidation(q, { min: value });
      });
    },

    setMaxSelections: (questionId, value) => {
      withQuestion(questionId, q => {
        if (!isMulti(q)) return;
        normalizeMultiValidation(q, { max: value });
      });
    },

    setLikertMin: (questionId, value) => {
      withQuestion(questionId, q => {
        if (!isLikert(q)) return;
        const min = Math.max(1, Math.floor(value));
        const max = Math.max(min, Math.floor(q.validation?.max ?? 5));
        q.validation = { ...q.validation, min, max };
      });
    },

    setLikertMax: (questionId, value) => {
      withQuestion(questionId, q => {
        if (!isLikert(q)) return;
        const max = Math.max(1, Math.floor(value));
        const min = Math.max(1, Math.min(Math.floor(q.validation?.min ?? 1), max));
        q.validation = { ...q.validation, min, max };
      });
    },

    setLikertLeftLabel: (questionId, label) => {
      withQuestion(questionId, q => {
        if (!isLikert(q)) return;
        q.leftLabel = /\S/.test(label) ? label : undefined;
      });
    },

    setLikertRightLabel: (questionId, label) => {
      withQuestion(questionId, q => {
        if (!isLikert(q)) return;
        q.rightLabel = /\S/.test(label) ? label : undefined;
      });
    },

    setTextFormat: (questionId, format) => {
      withQuestion(questionId, q => {
        if (!isText(q)) return;
        const prev = q.validation ?? {};
        const nextValidation: TextValidation = {
          format,
          minLength: (prev.minLength as number | undefined) ?? 0,
          maxLength: (prev.maxLength as number | undefined) ?? 280,
          // Clear pattern when switching to workEmail (mutually exclusive)
          pattern: format === 'workEmail' ? undefined : (prev.pattern as string | undefined),
        };
        q.validation = nextValidation;
      });
    },

    setTextMinLength: (questionId, value) => {
      withQuestion(questionId, q => {
        if (!isText(q)) return;
        const min = Math.max(0, Math.floor(value));
        const prev = q.validation ?? {};
        const max = Math.max(min, Math.floor((prev.maxLength as number | undefined) ?? 280));
        const nextValidation: TextValidation = {
          format: prev.format as TextFormat | undefined,
          minLength: min,
          maxLength: max,
          pattern: prev.pattern as string | undefined,
        };
        q.validation = nextValidation;
      });
    },

    setTextMaxLength: (questionId, value) => {
      withQuestion(questionId, q => {
        if (!isText(q)) return;
        const max = Math.max(0, Math.floor(value));
        const prev = q.validation ?? {};
        const min = Math.max(
          0,
          Math.min(Math.floor((prev.minLength as number | undefined) ?? 0), max)
        );
        const nextValidation: TextValidation = {
          format: prev.format as TextFormat | undefined,
          minLength: min,
          maxLength: max,
          pattern: prev.pattern as string | undefined,
        };
        q.validation = nextValidation;
      });
    },

    setTextPattern: (questionId, pattern) => {
      withQuestion(questionId, q => {
        if (!isText(q)) return;
        const current = q.validation ?? {};
        const min = typeof current.minLength === 'number' ? (current.minLength as number) : 0;
        const max = typeof current.maxLength === 'number' ? (current.maxLength as number) : 280;
        const nextValidation: TextValidation = {
          format: current.format as TextFormat | undefined,
          minLength: min,
          maxLength: max,
          pattern,
        };
        q.validation = nextValidation;
      });
    },

    setNumberMinValue: (questionId, value) => {
      withQuestion(questionId, q => {
        if (!isNumber(q)) return;
        const currentMax = q.validation?.maxValue;
        const min = typeof value === 'number' && Number.isFinite(value) ? value : undefined;
        const max =
          typeof currentMax === 'number' &&
          Number.isFinite(currentMax) &&
          typeof min === 'number' &&
          Number.isFinite(min)
            ? Math.max(min, currentMax)
            : currentMax;
        const nextValidation: NumberValidation = {
          minValue: min,
          maxValue: max,
          integer: q.validation?.integer,
        };
        q.validation = nextValidation;
      });
    },

    setNumberMaxValue: (questionId, value) => {
      withQuestion(questionId, q => {
        if (!isNumber(q)) return;
        const currentMin = q.validation?.minValue;
        const max = typeof value === 'number' && Number.isFinite(value) ? value : undefined;
        const min =
          typeof currentMin === 'number' &&
          Number.isFinite(currentMin) &&
          typeof max === 'number' &&
          Number.isFinite(max)
            ? Math.min(currentMin, max)
            : currentMin;
        const nextValidation: NumberValidation = {
          minValue: min,
          maxValue: max,
          integer: q.validation?.integer,
        };
        q.validation = nextValidation;
      });
    },

    setNumberInteger: (questionId, integer) => {
      withQuestion(questionId, q => {
        if (!isNumber(q)) return;
        const nextValidation: NumberValidation = {
          minValue: q.validation?.minValue,
          maxValue: q.validation?.maxValue,
          integer,
        };
        q.validation = nextValidation;
      });
    },
  };
};
