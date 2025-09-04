import { Button } from '@aery/ui/components/button';
import { Label } from '@aery/ui/components/label';
import { Card } from '@aery/ui/components/card';
import { Textarea } from '@aery/ui/components/textarea';
import { useState } from 'react';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import type { PlanMatcherAIRouter, PlanMatcherProduct } from '@aery/types';
import { PlanMatcherEditModal } from './plan-matcher-edit-modal';

export function PlanMatcherSettings() {
  const products = useQuizDraftStore(s =>
    s.draft?.L?.quizType === 'product-plan-matcher'
      ? (s.draft.L.products ?? [])
      : []
  ) as PlanMatcherProduct[];
  const aiRouter = useQuizDraftStore(s =>
    s.draft?.L?.quizType === 'product-plan-matcher'
      ? (s.draft.L.aiRouter ?? { mode: 'default' })
      : { mode: 'default' }
  ) as PlanMatcherAIRouter;
  const setAIRouter = useQuizDraftStore(s => s.setPlanMatcherAIRouter);

  const [modalOpen, setModalOpen] = useState(false);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label className="text-sm font-medium">Products</Label>
        <Card
          role="button"
          tabIndex={0}
          className="hover:bg-accent cursor-pointer p-3"
          onClick={() => setModalOpen(true)}
          onKeyDown={e => {
            if (e.key === 'Enter' || e.key === ' ') {
              if (e.key === ' ') e.preventDefault();
              setModalOpen(true);
            }
          }}
          aria-haspopup="dialog"
          aria-expanded={modalOpen}
        >
          <div className="flex items-center justify-between">
            <div className="text-sm font-medium">Edit Products</div>
            <div className="text-muted-foreground text-xs">
              {products.length} option{products.length === 1 ? '' : 's'}
            </div>
          </div>
        </Card>
        <PlanMatcherEditModal open={modalOpen} onOpenChange={setModalOpen} />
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
            placeholder="Enter custom prompt"
            value={aiRouter.mode === 'custom' ? aiRouter.prompt : ''}
            onChange={e =>
              setAIRouter({ mode: 'custom', prompt: e.target.value })
            }
          />
        )}
      </div>
    </div>
  );
}
