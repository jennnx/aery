import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import type { QuizDraftPayload, Question } from '@aery/types';
import { useCanvasStore } from '@/hooks/use-canvas-store';
import { Select } from '@aery/ui/components/select';
import { Switch } from '@aery/ui/components/switch';
import { useQuizDraftStore as useDraftStore } from '@/hooks/use-quiz-draft-store';

export default function LogicPreviewPanel() {
  const quizType = useQuizDraftStore(s => s.draft?.L?.quizType);
  const logicFocus = useCanvasStore(s => s.logicFocus);
  const draft = useDraftStore(s => s.draft);

  const setOptionOutcome = useDraftStore(s => s.setOptionOutcome);
  const setOptionShortCircuit = useDraftStore(s => s.setOptionShortCircuit);
  const focusedQuestion: Question | null = (() => {
    if (quizType !== 'eligibility') return null;
    if (logicFocus?.kind === 'question') {
      const id = logicFocus.id;
      const list = (draft?.Q ?? []);
      return list.find(q => q.id === id) ?? null;
    }
    return null;
  })();

  if (quizType !== 'product-plan-matcher' && quizType !== 'eligibility') {
    return (
      <section
        aria-label="Logic preview"
        className="w-full max-w-md text-center text-gray-500"
      >
        <p data-testid="logic-preview-empty">
          Nothing to preview yet. (Quiz type: {quizType ?? 'unknown'})
        </p>
      </section>
    );
  }

  if (quizType === 'product-plan-matcher') {
    const L = draft?.L;
    const products = L?.quizType === 'product-plan-matcher' ? (L.products ?? []) : [];
    const aiRouter = L?.quizType === 'product-plan-matcher' ? (L.aiRouter ?? { mode: 'default' }) : { mode: 'default' };
    return (
      <section
        aria-label="Logic preview"
        className="w-full max-w-md space-y-4 text-left"
      >
        <div className="space-y-3">
          {products.map(p => (
            <div key={p.id} className="rounded border p-3">
              <div className="font-medium">{p.name}</div>
              <p className="text-sm text-gray-600">{p.description}</p>
            </div>
          ))}
        </div>
        {aiRouter.mode === 'custom' && (
          <p className="text-xs text-gray-500">
            Custom prompt: {aiRouter.prompt}
          </p>
        )}
      </section>
    );
  }

  // Eligibility preview
  return (
    <section
      aria-label="Logic preview"
      className="w-full max-w-md space-y-4 text-left"
    >
      {logicFocus?.kind === 'results' ? (
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="text-sm font-medium">Results</div>
            <div className="space-y-2">
              {(() => {
                const L = draft?.L;
                const outcomes = L?.quizType === 'eligibility' ? (L.outcomes ?? []) : [];
                return outcomes;
              })().map(o => (
                <div key={o.id} className="rounded border p-3">
                  <div className="font-medium">{o.name}</div>
                  {o.description ? (
                    <p className="text-sm text-gray-600">{o.description}</p>
                  ) : null}
                  <p className="mt-1 text-xs text-gray-500">
                    id: <code>{o.id}</code>
                  </p>
                </div>
              ))}
            </div>
          </div>
          {(() => {
            const L = draft?.L;
            const router = L?.quizType === 'eligibility' ? (L.aiRouter ?? { mode: 'default' }) : { mode: 'default' };
            return router.mode === 'custom';
          })() && (
            <div className="rounded border p-3">
              <div className="text-sm font-medium">AI Router Prompt</div>
              <p className="mt-1 text-xs text-gray-600">
                {(() => {
                  const L = draft?.L;
                  const router = L?.quizType === 'eligibility' ? (L.aiRouter ?? { mode: 'default' }) : { mode: 'default' };
                  return router.mode === 'custom' ? router.prompt : '';
                })()}
              </p>
            </div>
          )}
        </div>
      ) : focusedQuestion ? (
        <div className="space-y-4">
          <div className="text-sm font-medium">Map answers to outcomes</div>
          {focusedQuestion.type === 'single' || focusedQuestion.type === 'multi' ? (
            <div className="space-y-3">
              {focusedQuestion.options.map((opt, idx) => (
                <div key={opt.id} className="rounded border p-3">
                  <div className="mb-2 text-sm font-medium">{opt.label}</div>
                  <div className="flex items-center gap-3">
                    <div className="w-56">
                      <Select.Root
                        value={opt.outcomeId ?? ''}
                        onValueChange={(val: string) => setOptionOutcome(focusedQuestion.id, idx, val || null)}
                      >
                        <Select.Trigger>
                          <Select.Value>
                            {(value: string) => (
                              <span>
                                {value
                                  ? (() => {
                                      const L = draft?.L;
                                      const outcomes = L?.quizType === 'eligibility' ? (L.outcomes ?? []) : [];
                                      const found = outcomes.find(o => o.id === value);
                                      return found ? found.name : 'Unknown outcome';
                                    })()
                                  : 'Pass through to AI'}
                              </span>
                            )}
                          </Select.Value>
                        </Select.Trigger>
                        <Select.Portal>
                          <Select.Positioner
                            className="z-[9999] outline-none select-none"
                            side="bottom"
                            align="center"
                            sideOffset={8}
                            positionMethod="absolute"
                          >
                            <Select.Popup>
                              <Select.Item value="">Pass through to AI</Select.Item>
                              {(() => {
                                const L = draft?.L;
                                const outcomes = L?.quizType === 'eligibility' ? (L.outcomes ?? []) : [];
                                return outcomes;
                              })().map(o => (
                                <Select.Item key={o.id} value={o.id}>
                                  {o.name}
                                </Select.Item>
                              ))}
                            </Select.Popup>
                          </Select.Positioner>
                        </Select.Portal>
                      </Select.Root>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={Boolean(opt.shortCircuit)}
                        onCheckedChange={v => setOptionShortCircuit(focusedQuestion.id, idx, v)}
                        id={`sc-${opt.id}`}
                      />
                      <label htmlFor={`sc-${opt.id}`} className="text-xs text-gray-600">
                        End quiz early when selected
                      </label>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-sm text-gray-600">
              Rule editor for this question type coming soon.
            </div>
          )}
        </div>
      ) : (
        <div className="text-sm text-gray-600">Select a question from the left to map its answers to outcomes.</div>
      )}
    </section>
  );
}
