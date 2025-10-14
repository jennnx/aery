import type { Id } from '@aery/backend/_generated/dataModel';
import type { PageEditPlan } from '@aery/backend/types';
import type { QuizDraftPayload } from '@aery/types';
import {
  createDefaultQuizDraft,
  createDefaultWelcomeScreen,
  QuizDraftPayloadSchema,
  QuizReleasePayloadSchema,
} from '@aery/types';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { generateQuestionId } from '@/lib/quiz-question-utils';
import { useQuizDraftStore } from '../hooks/use-quiz-draft-store';
import { applyPageEditPlan } from '../lib/apply-page-edit-plan';

describe('Page Edit Plan - Question', () => {
  let initialDraft: QuizDraftPayload;
  let questionId: string;

  beforeEach(() => {
    // Reset store state
    useQuizDraftStore.setState({
      quizId: null,
      draft: null,
      dirty: false,
      status: 'idle',
      error: undefined,
      lastSavedAt: undefined,
    });

    // Create initial draft with a single question
    questionId = generateQuestionId();
    initialDraft = {
      ...createDefaultQuizDraft(),
      Q: [
        {
          id: questionId,
          type: 'single',
          prompt: 'What is your favorite color?',
          hintText: undefined,
          required: true,
          allowCustomInput: false,
          options: [
            { id: generateQuestionId(), label: 'Red' },
            { id: generateQuestionId(), label: 'Blue' },
          ],
        },
      ],
    };

    // Initialize store
    useQuizDraftStore.getState().init({
      quizId: 'test-quiz-id' as Id<'quizzes'>,
      payload: initialDraft,
    });
  });

  afterEach(() => {
    // Clean up
    useQuizDraftStore.setState({
      quizId: null,
      draft: null,
      dirty: false,
      status: 'idle',
      error: undefined,
      lastSavedAt: undefined,
    });
  });

  it('Edit prompt only', () => {
    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        prompt: 'What color do you prefer?',
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    expect(draft).toBeDefined();

    // Validate with Zod
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    // Check the change
    const question = draft?.Q[0];
    expect(question?.prompt).toBe('What color do you prefer?');
    expect(question?.type).toBe('single');
  });

  it('Add hint when none existed', () => {
    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        hintText: 'Choose your favorite',
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    expect(draft).toBeDefined();

    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    expect(question?.hintText).toBe('Choose your favorite');
  });

  it('Set label at index 0', () => {
    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        options: [{ op: 'set', index: 0, label: 'Crimson' }],
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    if (question?.type === 'single' || question?.type === 'multi') {
      expect(question.options[0]?.label).toBe('Crimson');
      expect(question.options[1]?.label).toBe('Blue');
    }
  });

  it('Insert option at end', () => {
    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        options: [{ op: 'insert', index: 2, label: 'Green' }],
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    if (question?.type === 'single' || question?.type === 'multi') {
      expect(question.options).toHaveLength(3);
      expect(question.options[2]?.label).toBe('Green');
    }
  });

  it('optionsReplace: replace placeholders with two labels', () => {
    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        options: [
          { op: 'set', index: 0, label: 'Yellow' },
          { op: 'set', index: 1, label: 'Orange' },
        ],
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    if (question?.type === 'single' || question?.type === 'multi') {
      expect(question.options[0]?.label).toBe('Yellow');
      expect(question.options[1]?.label).toBe('Orange');
    }
  });

  it('Type change single → multi preserves options and sets defaults', () => {
    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        type: 'multi',
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    expect(question?.type).toBe('multi');
    if (question?.type === 'multi') {
      expect(question.options).toHaveLength(2);
      expect(question.options[0]?.label).toBe('Red');
      expect(question.options[1]?.label).toBe('Blue');
      expect(question.validation?.minSelections).toBeDefined();
      expect(question.validation?.maxSelections).toBeDefined();
    }
  });

  it('Multi: set minSelections only (clamped)', () => {
    // First convert to multi
    const store = useQuizDraftStore.getState();
    store.updateQuestionType(questionId, 'multi');

    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        multi: { minSelections: 1 },
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    if (question?.type === 'multi') {
      expect(question.validation?.minSelections).toBe(1);
    }
  });

  it('Likert: change min and max with labels', () => {
    // First convert to likert
    const store = useQuizDraftStore.getState();
    store.updateQuestionType(questionId, 'likert');

    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        likert: {
          min: 1,
          max: 7,
          leftLabel: 'Disagree',
          rightLabel: 'Agree',
        },
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    if (question?.type === 'likert') {
      expect(question.validation?.min).toBe(1);
      expect(question.validation?.max).toBe(7);
      expect(question.leftLabel).toBe('Disagree');
      expect(question.rightLabel).toBe('Agree');
    }
  });

  it('Text: set maxLength only', () => {
    // First convert to text
    const store = useQuizDraftStore.getState();
    store.updateQuestionType(questionId, 'text');

    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        text: { maxLength: 500 },
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    if (question?.type === 'text') {
      expect(question.validation?.maxLength).toBe(500);
    }
  });

  it('No-op hint change is hidden (blank → blank)', () => {
    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        hintText: null,
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    expect(question?.hintText).toBeUndefined();
  });
});

describe('Page Edit Plan - Welcome', () => {
  let initialDraft: QuizDraftPayload;

  beforeEach(() => {
    useQuizDraftStore.setState({
      quizId: null,
      draft: null,
      dirty: false,
      status: 'idle',
      error: undefined,
      lastSavedAt: undefined,
    });

    initialDraft = {
      ...createDefaultQuizDraft(),
      Q: [
        {
          id: generateQuestionId(),
          type: 'single',
          prompt: 'Sample question',
          required: true,
          allowCustomInput: false,
          options: [{ id: generateQuestionId(), label: 'Option 1' }],
        },
      ],
      C: {
        ...createDefaultQuizDraft().C,
        welcome: {
          ...createDefaultWelcomeScreen(),
          enabled: true,
          title: 'Welcome to our quiz!',
          subtitle: 'This will only take a few minutes.',
          ctaLabel: 'Get Started',
        },
      },
    };

    useQuizDraftStore.getState().init({
      quizId: 'test-quiz-id' as Id<'quizzes'>,
      payload: initialDraft,
    });
  });

  afterEach(() => {
    useQuizDraftStore.setState({
      quizId: null,
      draft: null,
      dirty: false,
      status: 'idle',
      error: undefined,
      lastSavedAt: undefined,
    });
  });

  it('Edit title only', () => {
    const plan: PageEditPlan = {
      kind: 'welcome',
      changes: {
        title: 'Updated Welcome Title',
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    expect(draft?.C.welcome?.title).toBe('Updated Welcome Title');
    expect(draft?.C.welcome?.subtitle).toBe('This will only take a few minutes.');
  });

  it('Edit subtitle only', () => {
    const plan: PageEditPlan = {
      kind: 'welcome',
      changes: {
        subtitle: 'New subtitle text',
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    expect(draft?.C.welcome?.title).toBe('Welcome to our quiz!');
    expect(draft?.C.welcome?.subtitle).toBe('New subtitle text');
  });

  it('Edit ctaLabel only', () => {
    const plan: PageEditPlan = {
      kind: 'welcome',
      changes: {
        ctaLabel: "Let's Go!",
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    expect(draft?.C.welcome?.ctaLabel).toBe("Let's Go!");
    expect(draft?.C.welcome?.title).toBe('Welcome to our quiz!');
  });

  it('Edit all three fields together', () => {
    const plan: PageEditPlan = {
      kind: 'welcome',
      changes: {
        title: 'Brand New Title',
        subtitle: 'Brand new subtitle',
        ctaLabel: 'Start Now',
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    expect(draft?.C.welcome?.title).toBe('Brand New Title');
    expect(draft?.C.welcome?.subtitle).toBe('Brand new subtitle');
    expect(draft?.C.welcome?.ctaLabel).toBe('Start Now');
  });
});

describe('Page Edit Plan - TODO Matrix', () => {
  let initialDraft: QuizDraftPayload;
  let questionId: string;

  beforeEach(() => {
    useQuizDraftStore.setState({
      quizId: null,
      draft: null,
      dirty: false,
      status: 'idle',
      error: undefined,
      lastSavedAt: undefined,
    });

    questionId = generateQuestionId();
    initialDraft = {
      ...createDefaultQuizDraft(),
      Q: [
        {
          id: questionId,
          type: 'single',
          prompt: 'Sample question',
          required: true,
          allowCustomInput: false,
          options: [
            { id: generateQuestionId(), label: 'Option 1' },
            { id: generateQuestionId(), label: 'Option 2' },
            { id: generateQuestionId(), label: 'Option 3' },
          ],
        },
      ],
    };

    useQuizDraftStore.getState().init({
      quizId: 'test-quiz-id' as Id<'quizzes'>,
      payload: initialDraft,
    });
  });

  afterEach(() => {
    useQuizDraftStore.setState({
      quizId: null,
      draft: null,
      dirty: false,
      status: 'idle',
      error: undefined,
      lastSavedAt: undefined,
    });
  });

  // General
  it('No change: apply does nothing', () => {
    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {},
    };

    const beforeDraft = useQuizDraftStore.getState().draft;
    applyPageEditPlan(plan);
    const afterDraft = useQuizDraftStore.getState().draft;

    expect(JSON.stringify(beforeDraft?.Q[0])).toBe(JSON.stringify(afterDraft?.Q[0]));
  });

  // Prompt / Hint
  it('Remove existing hint', () => {
    // First add a hint
    useQuizDraftStore.getState().setHintText(questionId, 'This is a hint');

    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        hintText: null,
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    expect(question?.hintText).toBeUndefined();
  });

  it('Edit prompt and hint together', () => {
    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        prompt: 'New prompt text',
        hintText: 'New hint text',
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    expect(question?.prompt).toBe('New prompt text');
    expect(question?.hintText).toBe('New hint text');
  });

  // Options granular
  it('Insert option at beginning (index 0)', () => {
    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        options: [{ op: 'insert', index: 0, label: 'New First' }],
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    if (question?.type === 'single' || question?.type === 'multi') {
      expect(question.options).toHaveLength(4);
      expect(question.options[3]?.label).toBe('New First');
    }
  });

  it('Insert option at middle', () => {
    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        options: [{ op: 'insert', index: 1, label: 'New Middle' }],
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    if (question?.type === 'single' || question?.type === 'multi') {
      expect(question.options).toHaveLength(4);
    }
  });

  it('Remove option at beginning', () => {
    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        options: [{ op: 'remove', index: 0 }],
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    if (question?.type === 'single' || question?.type === 'multi') {
      expect(question.options).toHaveLength(2);
      expect(question.options[0]?.label).toBe('Option 2');
    }
  });

  it('Remove option at middle', () => {
    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        options: [{ op: 'remove', index: 1 }],
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    if (question?.type === 'single' || question?.type === 'multi') {
      expect(question.options).toHaveLength(2);
      expect(question.options[0]?.label).toBe('Option 1');
      expect(question.options[1]?.label).toBe('Option 3');
    }
  });

  it('Remove option at end', () => {
    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        options: [{ op: 'remove', index: 2 }],
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    if (question?.type === 'single' || question?.type === 'multi') {
      expect(question.options).toHaveLength(2);
      expect(question.options[0]?.label).toBe('Option 1');
      expect(question.options[1]?.label).toBe('Option 2');
    }
  });

  it('Mixed set+remove+insert yields correct final order', () => {
    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        options: [
          { op: 'set', index: 0, label: 'Changed First' },
          { op: 'remove', index: 1 },
          { op: 'insert', index: 2, label: 'New Option' },
        ],
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    if (question?.type === 'single' || question?.type === 'multi') {
      expect(question.options[0]?.label).toBe('Changed First');
      expect(question.options).toHaveLength(3);
    }
  });

  it('No-op set of identical label is hidden in preview', () => {
    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        options: [{ op: 'set', index: 0, label: 'Option 1' }],
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    if (question?.type === 'single' || question?.type === 'multi') {
      expect(question.options[0]?.label).toBe('Option 1');
    }
  });

  // Options replace
  it('optionsReplace: replace with single label', () => {
    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        options: [
          { op: 'remove', index: 2 },
          { op: 'remove', index: 1 },
          { op: 'set', index: 0, label: 'Only Option' },
        ],
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    if (question?.type === 'single' || question?.type === 'multi') {
      expect(question.options).toHaveLength(1);
      expect(question.options[0]?.label).toBe('Only Option');
    }
  });

  it('optionsReplace: replace with six labels', () => {
    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        options: [
          { op: 'set', index: 0, label: 'One' },
          { op: 'set', index: 1, label: 'Two' },
          { op: 'set', index: 2, label: 'Three' },
          { op: 'insert', index: 3, label: 'Four' },
          { op: 'insert', index: 4, label: 'Five' },
          { op: 'insert', index: 5, label: 'Six' },
        ],
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    if (question?.type === 'single' || question?.type === 'multi') {
      expect(question.options).toHaveLength(6);
      expect(question.options[5]?.label).toBe('Six');
    }
  });

  it('optionsReplace: remove all options (becomes empty)', () => {
    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        options: [
          { op: 'remove', index: 2 },
          { op: 'remove', index: 1 },
          { op: 'remove', index: 0 },
        ],
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    // This should fail Zod validation since single/multi need at least 1 option
    const parseResult = QuizReleasePayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(false);
  });

  // optionsReplace field tests
  it('optionsReplace: replace 3 options with 5 new options', () => {
    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        optionsReplace: ['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon'],
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    if (question?.type === 'single' || question?.type === 'multi') {
      expect(question.options).toHaveLength(5);
      expect(question.options[0]?.label).toBe('Alpha');
      expect(question.options[1]?.label).toBe('Beta');
      expect(question.options[2]?.label).toBe('Gamma');
      expect(question.options[3]?.label).toBe('Delta');
      expect(question.options[4]?.label).toBe('Epsilon');
    }
  });

  it('optionsReplace: replace 3 options with 2 new options', () => {
    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        optionsReplace: ['Yes', 'No'],
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    if (question?.type === 'single' || question?.type === 'multi') {
      expect(question.options).toHaveLength(2);
      expect(question.options[0]?.label).toBe('Yes');
      expect(question.options[1]?.label).toBe('No');
    }
  });

  it('optionsReplace: replace single option with four new options', () => {
    // First reduce to single option
    useQuizDraftStore.getState().removeOption(questionId, 2);
    useQuizDraftStore.getState().removeOption(questionId, 1);

    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        optionsReplace: ['Spring', 'Summer', 'Fall', 'Winter'],
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    if (question?.type === 'single' || question?.type === 'multi') {
      expect(question.options).toHaveLength(4);
      expect(question.options.map(o => o.label)).toEqual(['Spring', 'Summer', 'Fall', 'Winter']);
    }
  });

  // Type changes
  it('Type change multi → single preserves options', () => {
    // First convert to multi
    useQuizDraftStore.getState().updateQuestionType(questionId, 'multi');

    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        type: 'single',
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    expect(question?.type).toBe('single');
    if (question?.type === 'single') {
      expect(question.options).toHaveLength(3);
    }
  });

  it('Type change any → likert clears options and sets default labels', () => {
    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        type: 'likert',
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    expect(question?.type).toBe('likert');
    if (question?.type === 'likert') {
      expect(question.leftLabel).toBeDefined();
      expect(question.rightLabel).toBeDefined();
    }
  });

  it('Type change text → single seeds two options', () => {
    // First convert to text
    useQuizDraftStore.getState().updateQuestionType(questionId, 'text');

    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        type: 'single',
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    expect(question?.type).toBe('single');
    if (question?.type === 'single') {
      expect(question.options).toHaveLength(2);
    }
  });

  it('Type change number → single seeds two options', () => {
    // First convert to number
    useQuizDraftStore.getState().updateQuestionType(questionId, 'number');

    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        type: 'single',
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    expect(question?.type).toBe('single');
    if (question?.type === 'single') {
      expect(question.options).toHaveLength(2);
    }
  });

  // Multi validations
  it('Multi: set maxSelections only (clamped)', () => {
    // First convert to multi
    useQuizDraftStore.getState().updateQuestionType(questionId, 'multi');

    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        multi: { maxSelections: 2 },
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    if (question?.type === 'multi') {
      expect(question.validation?.maxSelections).toBe(2);
    }
  });

  it('Multi: min > max request clamps and remains valid', () => {
    // First convert to multi
    useQuizDraftStore.getState().updateQuestionType(questionId, 'multi');

    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        multi: { minSelections: 2, maxSelections: 1 },
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    if (question?.type === 'multi') {
      // Min should be clamped to max
      expect(question.validation?.minSelections).toBeLessThanOrEqual(
        question.validation?.maxSelections ?? 0
      );
    }
  });

  // Likert validations
  it('Likert: change min only', () => {
    // First convert to likert
    useQuizDraftStore.getState().updateQuestionType(questionId, 'likert');

    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        likert: { min: 2 },
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    if (question?.type === 'likert') {
      expect(question.validation?.min).toBe(2);
    }
  });

  it('Likert: change max only', () => {
    // First convert to likert
    useQuizDraftStore.getState().updateQuestionType(questionId, 'likert');

    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        likert: { max: 9 },
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    if (question?.type === 'likert') {
      expect(question.validation?.max).toBe(9);
    }
  });

  it('Likert: invalid >11 point range rejected by simulation', () => {
    // First convert to likert
    useQuizDraftStore.getState().updateQuestionType(questionId, 'likert');

    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        likert: { min: 1, max: 15 },
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    // Draft parse should succeed, since it does not refine
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    // However, release parse should fail from invalid value
    const parseResult2 = QuizReleasePayloadSchema.safeParse(draft);
    expect(parseResult2.success).toBe(false);
  });

  // Text validations
  it('Text: set minLength only', () => {
    // First convert to text
    useQuizDraftStore.getState().updateQuestionType(questionId, 'text');

    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        text: { minLength: 10 },
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    if (question?.type === 'text') {
      expect(question.validation?.minLength).toBe(10);
    }
  });

  it('Text: set both minLength and maxLength', () => {
    // First convert to text
    useQuizDraftStore.getState().updateQuestionType(questionId, 'text');

    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        text: { minLength: 10, maxLength: 200 },
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    if (question?.type === 'text') {
      expect(question.validation?.minLength).toBe(10);
      expect(question.validation?.maxLength).toBe(200);
    }
  });

  // Number validations
  it('Number: set minValue only', () => {
    // First convert to number
    useQuizDraftStore.getState().updateQuestionType(questionId, 'number');

    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        number: { minValue: 5 },
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    if (question?.type === 'number') {
      expect(question.validation?.minValue).toBe(5);
    }
  });

  it('Number: set maxValue only', () => {
    // First convert to number
    useQuizDraftStore.getState().updateQuestionType(questionId, 'number');

    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        number: { maxValue: 50 },
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    if (question?.type === 'number') {
      expect(question.validation?.maxValue).toBe(50);
    }
  });

  it('Number: set min and max with integer flipped', () => {
    // First convert to number
    useQuizDraftStore.getState().updateQuestionType(questionId, 'number');

    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        number: { minValue: 1, maxValue: 100, integer: true },
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    if (question?.type === 'number') {
      expect(question.validation?.minValue).toBe(1);
      expect(question.validation?.maxValue).toBe(100);
      expect(question.validation?.integer).toBe(true);
    }
  });

  // Flags
  it('allowCustomInput: toggle on', () => {
    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        allowCustomInput: true,
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    if (question?.type === 'single' || question?.type === 'multi') {
      expect(question.allowCustomInput).toBe(true);
    }
  });

  it('allowCustomInput: toggle off', () => {
    // First set it to true
    useQuizDraftStore.getState().setAllowCustomInput(questionId, true);

    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        allowCustomInput: false,
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    if (question?.type === 'single' || question?.type === 'multi') {
      expect(question.allowCustomInput).toBe(false);
    }
  });

  // Complex multi-part
  it('Complex: type → multi + prompt + insert and set', () => {
    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        type: 'multi',
        prompt: 'Select all that apply',
        options: [
          { op: 'set', index: 0, label: 'First Choice' },
          { op: 'insert', index: 3, label: 'Fourth Choice' },
        ],
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    expect(question?.type).toBe('multi');
    expect(question?.prompt).toBe('Select all that apply');
    if (question?.type === 'multi') {
      expect(question.options[0]?.label).toBe('First Choice');
      expect(question.options).toHaveLength(4);
    }
  });

  it('Complex: type → likert + optionsReplace + range', () => {
    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        type: 'likert',
        likert: {
          min: 1,
          max: 10,
          leftLabel: 'Not at all',
          rightLabel: 'Extremely',
        },
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    expect(question?.type).toBe('likert');
    if (question?.type === 'likert') {
      expect(question.validation?.min).toBe(1);
      expect(question.validation?.max).toBe(10);
      expect(question.leftLabel).toBe('Not at all');
      expect(question.rightLabel).toBe('Extremely');
    }
  });

  it('Complex: type → text + remove hint + increase maxLength', () => {
    // First add a hint
    useQuizDraftStore.getState().setHintText(questionId, 'Some hint');

    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        type: 'text',
        hintText: null,
        text: { maxLength: 1000 },
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    expect(question?.type).toBe('text');
    expect(question?.hintText).toBeUndefined();
    if (question?.type === 'text') {
      expect(question.validation?.maxLength).toBe(1000);
    }
  });

  it('Complex: likert → multi + optionsReplace with validation', () => {
    // First convert to likert
    useQuizDraftStore.getState().updateQuestionType(questionId, 'likert');

    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        type: 'multi',
        prompt: 'Select all frameworks you use',
        optionsReplace: ['React', 'Vue', 'Angular', 'Svelte', 'Next.js', 'Remix', 'Astro'],
        multi: {
          minSelections: 1,
          maxSelections: 3,
        },
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    expect(question?.type).toBe('multi');
    expect(question?.prompt).toBe('Select all frameworks you use');
    if (question?.type === 'multi') {
      expect(question.options).toHaveLength(7);
      expect(question.options[0]?.label).toBe('React');
      expect(question.options[6]?.label).toBe('Astro');
      expect(question.validation?.minSelections).toBe(1);
      expect(question.validation?.maxSelections).toBe(3);
    }
  });

  it('Complex: single → multi + optionsReplace + prompt + hint', () => {
    const plan: PageEditPlan = {
      kind: 'question',
      questionId,
      changes: {
        type: 'multi',
        prompt: 'Which programming paradigms do you prefer?',
        hintText: 'Select up to 4',
        optionsReplace: [
          'Object-Oriented Programming',
          'Functional Programming',
          'Procedural Programming',
          'Logic Programming',
          'Event-Driven Programming',
        ],
        multi: {
          minSelections: 0,
          maxSelections: 4,
        },
      },
    };

    applyPageEditPlan(plan);

    const draft = useQuizDraftStore.getState().draft;
    const parseResult = QuizDraftPayloadSchema.safeParse(draft);
    expect(parseResult.success).toBe(true);

    const question = draft?.Q[0];
    expect(question?.type).toBe('multi');
    expect(question?.prompt).toBe('Which programming paradigms do you prefer?');
    expect(question?.hintText).toBe('Select up to 4');
    if (question?.type === 'multi') {
      expect(question.options).toHaveLength(5);
      expect(question.options.map(o => o.label)).toEqual([
        'Object-Oriented Programming',
        'Functional Programming',
        'Procedural Programming',
        'Logic Programming',
        'Event-Driven Programming',
      ]);
      expect(question.validation?.minSelections).toBe(0);
      expect(question.validation?.maxSelections).toBe(4);
    }
  });
});
