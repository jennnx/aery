import { useMemo, useCallback, useEffect } from "react";
import StepTitle from "@/components/onboarding/common/step-title";
import { RadioOptionCard } from "@/components/onboarding/common/radio-option-card";
import KeyboardTip from "@/components/onboarding/common/keyboard-tip";
import { useKeyboardNavigation } from "@/hooks/use-keyboard-navigation";
import { useStepState } from "@/hooks/use-step-state";
import type { StepData } from "@/types/onboarding.types";

type Props = {
  data: StepData;
  updateData: (newData: Partial<StepData>) => void;
  onValidation: (isValid: boolean) => void;
};

export default function Step1QuizIdea({
  data,
  updateData,
  onValidation,
}: Props) {
  const [selectedOption, setSelectedOption] = useStepState(
    "quizIdea",
    data.quizIdea,
    updateData,
  );

  useEffect(() => {
    onValidation(!!selectedOption);
  }, [selectedOption, onValidation]);

  const options = useMemo(
    () => [
      {
        id: "no",
        label: "No, I want Aery to research the best-fit for my business",
        key: "A",
      },
      {
        id: "yes-general",
        label: "Yes, but I need help refining it",
        key: "B",
      },
      {
        id: "yes-specific",
        label: "Yes, I have a very specific idea",
        key: "C",
      },
    ],
    [],
  );

  const handleSelect = useCallback(
    (id: string) => {
      setSelectedOption(id);
    },
    [setSelectedOption],
  );

  useKeyboardNavigation({
    options: options.map((o) => o.id),
    selected: selectedOption,
    setSelected: setSelectedOption,
    onEnter: () => {},
  });

  return (
    <>
      <StepTitle html="Do you have a <strong>quiz idea</strong> in mind?" />
      <div className="space-y-2 mb-8">
        {options.map((option) => (
          <RadioOptionCard
            key={option.id}
            option={{ id: option.id, label: option.label, keyHint: option.key }}
            selectedId={selectedOption}
            onSelect={handleSelect}
          />
        ))}
      </div>
      <KeyboardTip text="Use A-C to select, Arrow Keys to navigate" />
    </>
  );
}
