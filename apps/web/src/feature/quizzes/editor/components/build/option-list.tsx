import * as React from 'react';
import { Button } from '@aery/ui/components/button';
import { Plus } from 'lucide-react';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@aery/ui/components/input-group';
import { FieldSet, FieldTitle } from '@aery/ui/components/field';

type Option = {
  id: string;
  label: string;
};

type OptionsListContextValue = {
  questionId: string;
  options: Array<Option>;
  updateOptionLabel: (index: number, value: string) => void;
  removeOption: (index: number) => void;
  addOption: () => void;
};

const OptionsListContext = React.createContext<OptionsListContextValue | null>(
  null
);

function useOptionsListContext() {
  const context = React.useContext(OptionsListContext);
  if (!context) {
    throw new Error('OptionsList components must be used within OptionsList');
  }
  return context;
}

type OptionsListProps = {
  questionId: string;
  options: Array<Option>;
  children: React.ReactNode;
  title?: string;
};

export function OptionsList({
  questionId,
  options,
  children,
  title = 'Answer Options',
}: OptionsListProps) {
  const updateOptionLabel = useQuizDraftStore(s => s.updateOptionLabel);
  const removeOption = useQuizDraftStore(s => s.removeOption);
  const addOption = useQuizDraftStore(s => s.addOption);

  const contextValue: OptionsListContextValue = {
    questionId,
    options,
    updateOptionLabel: (index, value) =>
      updateOptionLabel(questionId, index, value),
    removeOption: index => removeOption(questionId, index),
    addOption: () => addOption(questionId),
  };

  return (
    <OptionsListContext.Provider value={contextValue}>
      <FieldSet>
        <FieldTitle>{title}</FieldTitle>
        <div className="space-y-2">{children}</div>
      </FieldSet>
    </OptionsListContext.Provider>
  );
}

type OptionListItemProps = {
  option: Option;
  index: number;
};

export function OptionListItem({ option, index }: OptionListItemProps) {
  const { options, updateOptionLabel, removeOption } = useOptionsListContext();

  return (
    <InputGroup>
      <InputGroupInput
        aria-label={`Option ${index + 1}`}
        value={option.label}
        onChange={e => updateOptionLabel(index, e.target.value)}
        placeholder={`Option ${index + 1}`}
      />
      <InputGroupAddon align="inline-end">
        <InputGroupButton
          aria-label="Remove option"
          title="Remove option"
          size="icon-xs"
          disabled={options.length <= 1}
          onClick={() => removeOption(index)}
        >
          <svg
            className="h-3 w-3"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
            />
          </svg>
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  );
}

type OptionListButtonProps = {
  children?: React.ReactNode;
  className?: string;
};

export function OptionListButton({
  children = 'Add Option',
  className,
}: OptionListButtonProps) {
  const { addOption } = useOptionsListContext();

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className={`w-full ${className || ''}`}
      onClick={addOption}
    >
      <Plus className="mr-2 h-4 w-4" />
      {children}
    </Button>
  );
}
