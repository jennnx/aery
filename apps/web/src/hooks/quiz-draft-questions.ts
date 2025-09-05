import type { Question } from '@aery/types';
import {
  createDefaultQuestion,
  generateQuestionId,
  isLikert,
  isMulti,
  isShortText,
  isSingle,
} from '@/lib/quiz-question-utils';
import type {
  ShortTextNumberValidation,
  ShortTextTextValidation,
} from '@/lib/quiz-question-utils';
import { mutateDraft } from '@/hooks/quiz-draft-shared';
import type {
  SliceGet,
  SliceSet,
  SliceStoreBase,
} from '@/hooks/quiz-draft-shared';
// (avoid importing the store itself here to prevent circular dependencies)

/**
 * Public actions for the Questions slice. Keep names stable; UI relies on them.
 */
export type QuestionsSliceActions = {
  addQuestion: (
    kind: 'single' | 'multi' | 'likert' | 'shortText'
  ) => string | null;
  updatePrompt: (questionId: string, prompt: string) => void;
  setOptional: (questionId: string, optional: boolean) => void;
  updateQuestionType: (
    questionId: string,
    target: 'single' | 'multi' | 'likert' | 'shortText',
    options?: { multiple?: boolean }
  ) => void;
  addOption: (questionId: string, label?: string) => void;
  removeOption: (questionId: string, index: number) => void;
  updateOptionLabel: (questionId: string, index: number, label: string) => void;
  setOptionOutcome: (
    questionId: string,
    index: number,
    outcomeId: string | undefined
  ) => void;
  setOptionShortCircuit: (
    questionId: string,
    index: number,
    shortCircuit: boolean
  ) => void;
  setMinSelections: (questionId: string, value: number) => void;
  setMaxSelections: (questionId: string, value: number) => void;
  setLikertMin: (questionId: string, value: number) => void;
  setLikertMax: (questionId: string, value: number) => void;
  setShortTextSubtype: (questionId: string, subtype: 'text' | 'number') => void;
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
    draft: (SliceStoreBase['draft'] & { Q?: Array<Question> }) | null;
  },
>(
  set: SliceSet<TState>,
  get: SliceGet<TState>
): QuestionsSliceActions => {
  // Local helper to mutate a specific question using the slice's set/get
  const withQuestion = (
    questionId: string,
    fn: (q: Question) => void
  ): void => {
    mutateDraft(set, (state, draft) => {
      const q = (draft.Q ?? []).find((x: Question) => x.id === questionId);
      if (!q) return;
      fn(q);
    });
  };

  const withSingleOrMulti = (
    questionId: string,
    fn: (q: Extract<Question, { type: 'single' | 'multi' }>) => void
  ): void => {
    const d = get().draft;
    const q = (d?.Q ?? []).find((x: Question) => x.id === questionId);
    if (!q || !(isSingle(q) || isMulti(q))) return;
    withQuestion(questionId, q2 =>
      fn(q2 as Extract<Question, { type: 'single' | 'multi' }>)
    );
  };

  return {
    addQuestion: kind => {
      if (!get().draft) return null;
      const id = generateQuestionId();
      mutateDraft(set, (state, draft) => {
        draft.Q = [...(draft.Q ?? []), createDefaultQuestion(kind, id)];
      });
      return id;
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

    updateQuestionType: (questionId, target, opts) => {
      mutateDraft(set, (state, draft) => {
        const idx = (draft.Q ?? []).findIndex(q => q.id === questionId);
        if (idx < 0) return;
        const q = (draft.Q ?? [])[idx]!;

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
            outcomeId?: string;
            shortCircuit?: boolean;
          }> =
            isSingle(q) || isMulti(q)
              ? q.options.map(o => ({
                  id: o.id,
                  label: o.label,
                  outcomeId: o.outcomeId,
                  shortCircuit: o.shortCircuit,
                }))
              : [
                  { id: generateQuestionId(), label: 'Option 1' },
                  { id: generateQuestionId(), label: 'Option 2' },
                ];
          if (target === 'multi' || opts?.multiple) {
            const cap = existingOptions.length;
            const maxSelections = cap === 0 ? 0 : Math.max(1, Math.min(cap, 2));
            (draft.Q ?? [])[idx] = {
              ...carry,
              type: 'multi',
              validation: { minSelections: 0, maxSelections },
              options: existingOptions,
            };
          } else {
            (draft.Q ?? [])[idx] = {
              ...carry,
              type: 'single',
              options: existingOptions,
            };
          }
        } else if (target === 'likert') {
          (draft.Q ?? [])[idx] = {
            ...carry,
            type: 'likert',
            validation: { min: 1, max: 5 },
          };
        } else if (target === 'shortText') {
          (draft.Q ?? [])[idx] = {
            ...carry,
            type: 'shortText',
            subtype: 'text',
            validation: { minLength: 0, maxLength: 280 },
          };
        }
      });
    },

    addOption: (questionId, label = 'Option') => {
      withSingleOrMulti(questionId, q => {
        const optId = generateQuestionId();
        q.options = [...q.options, { id: optId, label }];
        if (isMulti(q)) {
          const cap = q.options.length;
          const max =
            cap === 0
              ? 0
              : Math.max(1, Math.min(q.validation?.maxSelections ?? cap, cap));
          const min = Math.max(
            0,
            Math.min(q.validation?.minSelections ?? 0, max)
          );
          q.validation = {
            ...q.validation,
            minSelections: min,
            maxSelections: max,
          };
        }
      });
    },

    removeOption: (questionId, index) => {
      withSingleOrMulti(questionId, q => {
        q.options = q.options.filter((_, i) => i !== index);
        if (isMulti(q)) {
          const cap = q.options.length;
          const max =
            cap === 0
              ? 0
              : Math.max(1, Math.min(q.validation?.maxSelections ?? cap, cap));
          const min = Math.max(
            0,
            Math.min(q.validation?.minSelections ?? 0, max)
          );
          q.validation = {
            ...q.validation,
            minSelections: min,
            maxSelections: max,
          };
        }
      });
    },

    updateOptionLabel: (questionId, index, label) => {
      withSingleOrMulti(questionId, q => {
        q.options = q.options.map((o, i) =>
          i === index ? { ...o, label } : o
        );
      });
    },

    setOptionOutcome: (questionId, index, outcomeId) => {
      withSingleOrMulti(questionId, q => {
        q.options = q.options.map((o, i) =>
          i === index ? { ...o, outcomeId: outcomeId ?? undefined } : o
        );
      });
    },

    setOptionShortCircuit: (questionId, index, shortCircuit) => {
      withSingleOrMulti(questionId, q => {
        q.options = q.options.map((o, i) =>
          i === index ? { ...o, shortCircuit } : o
        );
      });
    },

    setMinSelections: (questionId, value) => {
      withQuestion(questionId, q => {
        if (!isMulti(q)) return;
        const cap = q.options.length;
        const min = Math.max(0, Math.min(Math.floor(value), cap));
        const max = Math.max(
          min,
          Math.min(Math.floor(q.validation?.maxSelections ?? cap), cap)
        );
        q.validation = {
          ...q.validation,
          minSelections: min,
          maxSelections: max,
        };
      });
    },

    setMaxSelections: (questionId, value) => {
      withQuestion(questionId, q => {
        if (!isMulti(q)) return;
        const cap = q.options.length;
        const max =
          cap === 0 ? 0 : Math.max(1, Math.min(Math.floor(value), cap));
        const min = Math.max(
          0,
          Math.min(Math.floor(q.validation?.minSelections ?? 0), max)
        );
        q.validation = {
          ...q.validation,
          minSelections: min,
          maxSelections: max,
        };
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
        const min = Math.max(
          1,
          Math.min(Math.floor(q.validation?.min ?? 1), max)
        );
        q.validation = { ...q.validation, min, max };
      });
    },

    setShortTextSubtype: (questionId, subtype) => {
      withQuestion(questionId, q => {
        if (!isShortText(q)) return;
        q.subtype = subtype;
        const v = q.validation ?? {};
        q.validation =
          subtype === 'text'
            ? {
                minLength: (v.minLength as number | undefined) ?? 0,
                maxLength: (v.maxLength as number | undefined) ?? 280,
                pattern: v.pattern as string | undefined,
              }
            : {
                minValue: (v.minValue as number | undefined) ?? 0,
                maxValue: (v.maxValue as number | undefined) ?? 100,
                integer: (v.integer as boolean | undefined) ?? false,
              };
      });
    },

    setTextMinLength: (questionId, value) => {
      withQuestion(questionId, q => {
        if (!isShortText(q) || q.subtype !== 'text') return;
        const min = Math.max(0, Math.floor(value));
        const prev = q.validation ?? {};
        const max = Math.max(
          min,
          Math.floor((prev.maxLength as number | undefined) ?? 280)
        );
        const nextValidation: ShortTextTextValidation = {
          minLength: min,
          maxLength: max,
          pattern: prev.pattern as string | undefined,
        };
        q.validation = nextValidation;
      });
    },

    setTextMaxLength: (questionId, value) => {
      withQuestion(questionId, q => {
        if (!isShortText(q) || q.subtype !== 'text') return;
        const max = Math.max(0, Math.floor(value));
        const prev = q.validation ?? {};
        const min = Math.max(
          0,
          Math.min(Math.floor((prev.minLength as number | undefined) ?? 0), max)
        );
        const nextValidation: ShortTextTextValidation = {
          minLength: min,
          maxLength: max,
          pattern: prev.pattern as string | undefined,
        };
        q.validation = nextValidation;
      });
    },

    setTextPattern: (questionId, pattern) => {
      withQuestion(questionId, q => {
        if (!isShortText(q) || q.subtype !== 'text') return;
        const current = q.validation ?? {};
        const min =
          typeof current.minLength === 'number'
            ? (current.minLength as number)
            : 0;
        const max =
          typeof current.maxLength === 'number'
            ? (current.maxLength as number)
            : 280;
        const nextValidation: ShortTextTextValidation = {
          minLength: min,
          maxLength: max,
          pattern,
        };
        q.validation = nextValidation;
      });
    },

    setNumberMinValue: (questionId, value) => {
      withQuestion(questionId, q => {
        if (!isShortText(q) || q.subtype !== 'number') return;
        const currentMax = q.validation?.maxValue;
        const min = typeof value === 'number' ? value : undefined;
        const max =
          typeof currentMax === 'number' && typeof min === 'number'
            ? Math.max(min, currentMax)
            : currentMax;
        const nextValidation: ShortTextNumberValidation = {
          minValue: min,
          maxValue: max,
          integer: q.validation?.integer,
        };
        q.validation = nextValidation;
      });
    },

    setNumberMaxValue: (questionId, value) => {
      withQuestion(questionId, q => {
        if (!isShortText(q) || q.subtype !== 'number') return;
        const currentMin = q.validation?.minValue;
        const max = typeof value === 'number' ? value : undefined;
        const min =
          typeof currentMin === 'number' && typeof max === 'number'
            ? Math.min(currentMin, max)
            : currentMin;
        const nextValidation: ShortTextNumberValidation = {
          minValue: min,
          maxValue: max,
          integer: q.validation?.integer,
        };
        q.validation = nextValidation;
      });
    },

    setNumberInteger: (questionId, integer) => {
      withQuestion(questionId, q => {
        if (!isShortText(q) || q.subtype !== 'number') return;
        const nextValidation: ShortTextNumberValidation = {
          minValue: q.validation?.minValue,
          maxValue: q.validation?.maxValue,
          integer,
        };
        q.validation = nextValidation;
      });
    },
  };
};
