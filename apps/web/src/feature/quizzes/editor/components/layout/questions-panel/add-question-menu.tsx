import Menu from '@aery/ui/components/dropdown-menu';
import { UI_QUESTION_TYPE_OPTIONS } from '@/feature/quizzes/editor/lib/ui-question-type-options';

type AddQuestionMenuProps = {
  onAdd: (type: 'single' | 'multi' | 'likert' | 'text' | 'number') => void;
};

export default function AddQuestionMenu({ onAdd }: AddQuestionMenuProps) {
  return (
    <Menu.Root>
      <Menu.Trigger className="border-input bg-background ring-offset-background hover:bg-accent hover:text-accent-foreground focus-visible:ring-ring inline-flex w-full items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50">
        Add Question
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner
          className="z-50 w-[var(--anchor-width)] outline-none"
          side="top"
          align="center"
          positionMethod="fixed"
          sideOffset={8}
        >
          <Menu.Popup>
            {UI_QUESTION_TYPE_OPTIONS.map(opt => (
              <Menu.Item
                key={opt.value}
                onClick={() =>
                  onAdd(
                    (opt.value === 'choice' ? 'single' : opt.value) as
                      | 'single'
                      | 'multi'
                      | 'likert'
                      | 'text'
                      | 'number'
                  )
                }
              >
                <div className="flex items-center gap-2 py-1.5">
                  <div className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 bg-white">
                    {(() => {
                      const Icon = opt.icon;
                      return <Icon className={`h-4 w-4 ${opt.iconClass}`} />;
                    })()}
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm font-medium text-gray-900">
                      {opt.label}
                    </span>
                  </div>
                </div>
              </Menu.Item>
            ))}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
