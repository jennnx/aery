import { Button } from '@aery/ui/components/button';
import { Label } from '@aery/ui/components/label';
import { Card } from '@aery/ui/components/card';
import { Textarea } from '@aery/ui/components/textarea';
import { useState } from 'react';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import type { PlanMatcherProduct } from '@aery/types';
import { PlanMatcherEditModal } from '@/components/editor/settings/logic/plan-matcher-edit-modal';

// Preserve referential equality when quiz type differs
const EMPTY_PRODUCTS: ReadonlyArray<PlanMatcherProduct> = Object.freeze([]);
const DEFAULT_AI_ROUTER = { mode: 'default' } as const;

export default function PlanMatcherCanvas() {
  const products = useQuizDraftStore(s => {
    const L = s.draft?.L;
    return L?.quizType === 'product-plan-matcher'
      ? (L.products ?? EMPTY_PRODUCTS)
      : EMPTY_PRODUCTS;
  }) as ReadonlyArray<PlanMatcherProduct>;
  const aiRouter = useQuizDraftStore(s => {
    const L = s.draft?.L;
    return L?.quizType === 'product-plan-matcher'
      ? (L.aiRouter ?? DEFAULT_AI_ROUTER)
      : DEFAULT_AI_ROUTER;
  });
  const setAIRouter = useQuizDraftStore(s => s.setPlanMatcherAIRouter);

  const [modalOpen, setModalOpen] = useState(false);
  const [savedPrompt, setSavedPrompt] = useState<string>('');

  return (
    <section
      aria-labelledby="plan-matcher-canvas-heading"
      className="w-full max-w-md space-y-6 text-left"
    >
      <h2 id="plan-matcher-canvas-heading" className="sr-only">
        Logic canvas — Plan/Products
      </h2>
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
            onClick={() => {
              if (aiRouter.mode === 'custom') setSavedPrompt(aiRouter.prompt);
              setAIRouter({ mode: 'default' } as const);
            }}
          >
            Default
          </Button>
          <Button
            variant={aiRouter.mode === 'custom' ? 'default' : 'outline'}
            size="sm"
            onClick={() =>
              setAIRouter({
                mode: 'custom',
                prompt:
                  aiRouter.mode === 'custom' ? aiRouter.prompt : savedPrompt,
              } as const)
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
            onChange={e => {
              const v = e.target.value;
              setSavedPrompt(v);
              setAIRouter({ mode: 'custom', prompt: v } as const);
            }}
          />
        )}
      </div>
    </section>
  );
}
