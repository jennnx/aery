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
// (avoid importing the store here to prevent circular dependencies)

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
    outcomeId: string | null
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

type DraftShape = {
  draft: { Q?: Array<Question> } | null;
  dirty: boolean;
  status: string;
  error?: string;
};

export type CreateQuestionsSlice = (
  set: (fn: (state: DraftShape) => void) => void,
  get: () => DraftShape
) => QuestionsSliceActions;

export const createQuestionsSlice: CreateQuestionsSlice = (set, get) => {
  // Local helper to mutate a specific question using the slice's set/get
  const withQuestion = (
    questionId: string,
    fn: (q: Question) => void
  ): void => {
    set(state => {
      const d = state.draft;
      if (!d) return;
      const q = (d.Q ?? []).find((x: Question) => x.id === questionId);
      if (!q) return;
      fn(q);
      state.dirty = true;
      state.status = 'idle';
      state.error = undefined;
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
      const { draft } = get();
      if (!draft) return null;
      const id = generateQuestionId();
      set(state => {
        if (!state.draft) return;
        state.draft.Q = [
          ...(state.draft.Q ?? []),
          createDefaultQuestion(kind, id),
        ];
        state.dirty = true;
        state.status = 'idle';
        state.error = undefined;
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
      set(state => {
        const ds = state.draft;
        if (!ds) return;
        const idx = (ds.Q ?? []).findIndex(
          (q: Question) => q.id === questionId
        );
        if (idx < 0) return;
        const q = (ds.Q ?? [])[idx]! as Question;

        const carry = {
          id: q.id,
          prompt: q.prompt,
          hintText: q.hintText,
          required: q.required,
        } as const;

        if (target === 'single' || target === 'multi') {
          const existingOptions: Array<{ id: string; label: string }> =
            isSingle(q) || isMulti(q)
              ? q.options.map(o => ({ id: o.id, label: o.label }))
              : [
                  { id: `${Date.now()}-1`, label: 'Option 1' },
                  { id: `${Date.now()}-2`, label: 'Option 2' },
                ];
          if (target === 'multi' || opts?.multiple) {
            const maxSelections = Math.max(
              1,
              Math.min(existingOptions.length, 2)
            );
            (ds.Q ?? [])[idx] = {
              ...carry,
              type: 'multi',
              validation: { minSelections: 0, maxSelections },
              options: existingOptions,
            } as Question;
          } else {
            (ds.Q ?? [])[idx] = {
              ...carry,
              type: 'single',
              options: existingOptions,
            } as Question;
          }
        } else if (target === 'likert') {
          (ds.Q ?? [])[idx] = {
            ...carry,
            type: 'likert',
            validation: { min: 1, max: 5 },
          } as Question;
        } else if (target === 'shortText') {
          const asText: Question = {
            ...carry,
            type: 'shortText',
            subtype: 'text',
            validation: { minLength: 0, maxLength: 280 },
          } as Question;
          (ds.Q ?? [])[idx] = asText;
        }
        state.dirty = true;
        state.status = 'idle';
        state.error = undefined;
      });
    },

    addOption: (questionId, label = 'Option') => {
      withSingleOrMulti(questionId, q => {
        const optId =
          typeof crypto !== 'undefined' && 'randomUUID' in crypto
            ? (crypto as unknown as { randomUUID: () => string }).randomUUID()
            : generateQuestionId();
        q.options = [...q.options, { id: optId, label }];
        if (isMulti(q)) {
          const cap = q.options.length;
          const max = Math.max(
            1,
            Math.min(q.validation?.maxSelections ?? cap, cap)
          );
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
          const max = Math.max(
            1,
            Math.min(q.validation?.maxSelections ?? cap, cap)
          );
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
          i === index
            ? { ...o, outcomeId: outcomeId ?? undefined }
            : o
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
        const max = Math.max(1, Math.min(Math.floor(value), cap));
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
        const v =
          (q as unknown as { validation?: Record<string, unknown> })
            .validation ?? {};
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
        const max = Math.max(
          min,
          Math.floor(
            (q as unknown as { validation?: { maxLength?: number } }).validation
              ?.maxLength ?? 280
          )
        );
        const nextValidation: ShortTextTextValidation = {
          ...(q.validation as Partial<ShortTextTextValidation>),
          minLength: min,
          maxLength: max,
        };
        q.validation = nextValidation;
      });
    },

    setTextMaxLength: (questionId, value) => {
      withQuestion(questionId, q => {
        if (!isShortText(q) || q.subtype !== 'text') return;
        const max = Math.max(0, Math.floor(value));
        const min = Math.max(
          0,
          Math.min(
            Math.floor(
              (q as unknown as { validation?: { minLength?: number } })
                .validation?.minLength ?? 0
            ),
            max
          )
        );
        const nextValidation: ShortTextTextValidation = {
          ...(q.validation as Partial<ShortTextTextValidation>),
          minLength: min,
          maxLength: max,
        };
        q.validation = nextValidation;
      });
    },

    setTextPattern: (questionId, pattern) => {
      withQuestion(questionId, q => {
        if (!isShortText(q) || q.subtype !== 'text') return;
        const current = q.validation as Partial<ShortTextTextValidation>;
        const min =
          typeof current.minLength === 'number' ? current.minLength : 0;
        const max =
          typeof current.maxLength === 'number' ? current.maxLength : 280;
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
        const currentMax = (
          q as unknown as { validation?: { maxValue?: number } }
        ).validation?.maxValue;
        const min = typeof value === 'number' ? value : undefined;
        const max =
          typeof currentMax === 'number' && typeof min === 'number'
            ? Math.max(min, currentMax)
            : currentMax;
        const nextValidation: ShortTextNumberValidation = {
          ...(q.validation as Partial<ShortTextNumberValidation>),
          minValue: min,
          maxValue: max,
        };
        q.validation = nextValidation;
      });
    },

    setNumberMaxValue: (questionId, value) => {
      withQuestion(questionId, q => {
        if (!isShortText(q) || q.subtype !== 'number') return;
        const currentMin = (
          q as unknown as { validation?: { minValue?: number } }
        ).validation?.minValue;
        const max = typeof value === 'number' ? value : undefined;
        const min =
          typeof currentMin === 'number' && typeof max === 'number'
            ? Math.min(currentMin, max)
            : currentMin;
        const nextValidation: ShortTextNumberValidation = {
          ...(q.validation as Partial<ShortTextNumberValidation>),
          minValue: min,
          maxValue: max,
        };
        q.validation = nextValidation;
      });
    },

    setNumberInteger: (questionId, integer) => {
      withQuestion(questionId, q => {
        if (!isShortText(q) || q.subtype !== 'number') return;
        const nextValidation: ShortTextNumberValidation = {
          ...(q.validation as Partial<ShortTextNumberValidation>),
          integer,
        };
        q.validation = nextValidation;
      });
    },
  };
};
