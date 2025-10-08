import type { Question } from '@aery/types';
import { Select } from '@aery/ui/components/select';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import {
  coerceToUIValue,
  getUIOptionByValue,
  UI_QUESTION_TYPE_OPTIONS,
  type UIQuestionType,
} from '@/feature/quizzes/editor/lib/ui-question-type-options';

export function QuestionTypeSelector({ question }: { question: Question }) {
  const updateQuestionType = useQuizDraftStore(s => s.updateQuestionType);
  const uiValue: UIQuestionType = coerceToUIValue(question.type);
  const current = getUIOptionByValue(uiValue);

  return (
    <div className="flex flex-col justify-between">
      <Select.Root
        value={uiValue}
        onValueChange={(v: UIQuestionType) => {
          const val = v === 'choice' ? 'single' : v;
          updateQuestionType(question.id, val);
        }}
      >
        <Select.Trigger className="hover:bg-muted w-56 cursor-pointer rounded text-xs">
          <div className="flex items-center gap-2">
            {(() => {
              const Icon = current.icon;
              return <Icon className="h-3.5 w-3.5 text-gray-900" aria-hidden />;
            })()}
            <span>{current.label}</span>
          </div>
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner>
            <Select.Popup>
              {UI_QUESTION_TYPE_OPTIONS.map(opt => (
                <Select.Item
                  key={opt.value}
                  value={opt.value}
                  className="text-xs"
                >
                  <div className="flex items-center gap-2">
                    {(() => {
                      const Icon = opt.icon;
                      return (
                        <Icon
                          className="h-3.5 w-3.5 text-gray-700"
                          aria-hidden
                        />
                      );
                    })()}
                    <span>{opt.label}</span>
                  </div>
                </Select.Item>
              ))}
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    </div>
  );
}
