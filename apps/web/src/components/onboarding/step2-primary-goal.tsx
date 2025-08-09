import { useMemo, useCallback, useEffect } from "react";
import StepTitle from "@/components/onboarding/common/step-title";
import { IconRadioOptionCard } from "@/components/onboarding/common/icon-radio-option-card";
import KeyboardTip from "@/components/onboarding/common/keyboard-tip";
import {
  UserPlus,
  Boxes,
  Megaphone,
  BadgeCheck,
  type LucideIcon,
} from "lucide-react";
import { useKeyboardNavigation } from "@/hooks/use-keyboard-navigation";
import { useStepState } from "@/hooks/use-step-state";
import type { StepData, QuizGoal } from "@/types/onboarding.types";

type Props = {
  data: StepData;
  updateData: (newData: Partial<StepData>) => void;
  onValidation: (isValid: boolean) => void;
};

export default function Step2PrimaryGoal({
  data,
  updateData,
  onValidation,
}: Props) {
  const [selectedOption, setSelectedOption] = useStepState(
    "primaryGoal",
    data.primaryGoal,
    updateData,
  );

  useEffect(() => {
    onValidation(!!selectedOption);
  }, [selectedOption, onValidation]);

  type Option = {
    id: string;
    label: string;
    description: string;
    key: string;
    icon: LucideIcon;
  };

  const options: Option[] = useMemo(
    () => [
      {
        id: "generate-leads",
        label: "Generate Leads",
        description: "Convert website visitors into qualified leads.",
        key: "A",
        icon: UserPlus,
      },
      {
        id: "match-product",
        label: "Match a Product",
        description: "Guide users to the right product or service plan.",
        key: "B",
        icon: Boxes,
      },
      {
        id: "generate-buzz",
        label: "Generate Buzz",
        description:
          "Create shareable experiences to drive social media virality.",
        key: "C",
        icon: Megaphone,
      },
      {
        id: "determine-eligibility",
        label: "Determine Eligibility",
        description:
          "Qualify users for offers or programs with clear requirements.",
        key: "D",
        icon: BadgeCheck,
      },
    ],
    [],
  );

  const handleSelect = useCallback(
    (id: string) => {
      setSelectedOption(id as QuizGoal);
    },
    [setSelectedOption],
  );

  useKeyboardNavigation<QuizGoal>({
    options: options.map((o) => o.id as QuizGoal),
    selected: selectedOption as QuizGoal | undefined,
    setSelected: (val: QuizGoal) => setSelectedOption(val),
    onEnter: () => {},
  });

  return (
    <>
      <StepTitle html="What's your <strong>primary goal</strong>?" />
      <div className="space-y-2 mb-8">
        {options.map((option) => (
          <IconRadioOptionCard
            key={option.id}
            option={{
              id: option.id,
              label: option.label,
              description: option.description,
              icon: option.icon,
              keyHint: option.key,
            }}
            selectedId={selectedOption}
            onSelect={handleSelect}
          />
        ))}
      </div>
      <KeyboardTip text="Use A-D to select, Arrow Keys to navigate" />
    </>
  );
}
