import { OptionListButton, OptionListItem, OptionsList } from './option-list.tsx';

type Option = {
  id: string;
  label: string;
};

export function OptionListEditor({
  questionId,
  options,
}: {
  questionId: string;
  options: Array<Option>;
}) {
  return (
    <OptionsList questionId={questionId} options={options}>
      {options.map((option, index) => (
        <OptionListItem key={option.id} option={option} index={index} />
      ))}
      <OptionListButton />
    </OptionsList>
  );
}
