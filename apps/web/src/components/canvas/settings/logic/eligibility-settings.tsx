import { Button } from '@aery/ui/components/button';
import { Label } from '@aery/ui/components/label';
import { Card } from '@aery/ui/components/card';
import { Textarea } from '@aery/ui/components/textarea';
import { Input } from '@aery/ui/components/input';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import type { EligibilityAIRouter, EligibilityOutcome, QuizDraftPayload } from '@aery/types';
import { useState } from 'react';

export function EligibilitySettings() {
  const draft = useQuizDraftStore(s => s.draft);
  const quizType = draft?.L?.quizType;
  const outcomes: EligibilityOutcome[] =
    draft?.L?.quizType === 'eligibility' ? draft.L.outcomes ?? [] : [];
  const aiRouter: EligibilityAIRouter =
    draft?.L?.quizType === 'eligibility' ? draft.L.aiRouter ?? { mode: 'default' } : { mode: 'default' };
  const setOutcomes = useQuizDraftStore(s => s.setEligibilityOutcomes);
  const setAIRouter = useQuizDraftStore(s => s.setEligibilityAIRouter);

  const [editingOutcome, setEditingOutcome] = useState<EligibilityOutcome | null>(null);

  if (quizType !== 'eligibility') return null;

  const handleAddOutcome = () => {
    const id = `outcome-${Date.now()}`;
    setOutcomes([...(outcomes ?? []), { id, name: 'New Outcome' }]);
    setEditingOutcome({ id, name: 'New Outcome' });
  };

  const handleUpdateOutcome = (id: string, patch: Partial<EligibilityOutcome>) => {
    const next = (outcomes ?? []).map(o => (o.id === id ? { ...o, ...patch } : o));
    setOutcomes(next);
  };

  const handleRemoveOutcome = (id: string) => {
    const next = (outcomes ?? []).filter(o => o.id !== id);
    setOutcomes(next);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label className="text-sm font-medium">Eligibility Outcomes</Label>
        <div className="space-y-2">
          {(outcomes ?? []).map(o => (
            <Card key={o.id} className="flex items-start gap-2 p-3">
              <div className="flex-1 space-y-2">
                <Input
                  value={o.name}
                  onChange={e => handleUpdateOutcome(o.id, { name: e.target.value })}
                  placeholder="Outcome name"
                />
                <Textarea
                  value={o.description ?? ''}
                  onChange={e => handleUpdateOutcome(o.id, { description: e.target.value })}
                  placeholder="Optional description"
                />
              </div>
              <div className="flex flex-col gap-2">
                <Button variant="outline" size="sm" onClick={() => setEditingOutcome(o)}>
                  Edit
                </Button>
                <Button variant="destructive" size="sm" onClick={() => handleRemoveOutcome(o.id)}>
                  Remove
                </Button>
              </div>
            </Card>
          ))}
        </div>
        <Button size="sm" onClick={handleAddOutcome}>
          Add Outcome
        </Button>
      </div>

      <div>
        <Label className="mb-1 block text-sm font-medium">AI Router</Label>
        <div className="flex items-center gap-2">
          <Button
            variant={aiRouter.mode === 'default' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setAIRouter({ mode: 'default' })}
          >
            Default
          </Button>
          <Button
            variant={aiRouter.mode === 'custom' ? 'default' : 'outline'}
            size="sm"
            onClick={() =>
              setAIRouter({
                mode: 'custom',
                prompt: aiRouter.mode === 'custom' ? aiRouter.prompt : '',
              })
            }
          >
            Custom Prompt
          </Button>
        </div>
        {aiRouter.mode === 'custom' && (
          <Textarea
            className="mt-2"
            placeholder="Describe how AI should route answers to outcomes. You can reference outcomes by name or id."
            value={aiRouter.mode === 'custom' ? aiRouter.prompt : ''}
            onChange={e => setAIRouter({ mode: 'custom', prompt: e.target.value })}
          />
        )}
      </div>

      {aiRouter.mode === 'custom' && (
        <Card className="space-y-2 p-3 text-xs text-gray-600">
          <div className="font-medium text-gray-700">Outcomes visible to AI</div>
          <ul className="list-disc pl-4">
            {(outcomes ?? []).map(o => (
              <li key={o.id}>
                <span className="font-medium">{o.name}</span> — id: <code>{o.id}</code>
                {o.description ? ` — ${o.description}` : ''}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

