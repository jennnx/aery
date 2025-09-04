import { Button } from '@aery/ui/components/button';
import { Input } from '@aery/ui/components/input';
import { Label } from '@aery/ui/components/label';
import { Textarea } from '@aery/ui/components/textarea';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import type { PlanMatcherAIRouter, PlanMatcherProduct } from '@aery/types';

export function PlanMatcherSettings() {
  const products = useQuizDraftStore(s =>
    s.draft?.L?.quizType === 'product-plan-matcher'
      ? (s.draft.L.products ?? [])
      : []
  ) as PlanMatcherProduct[];
  const setProducts = useQuizDraftStore(s => s.setPlanMatcherProducts);
  const aiRouter = useQuizDraftStore(s =>
    s.draft?.L?.quizType === 'product-plan-matcher'
      ? (s.draft.L.aiRouter ?? { mode: 'default' })
      : { mode: 'default' }
  ) as PlanMatcherAIRouter;
  const setAIRouter = useQuizDraftStore(s => s.setPlanMatcherAIRouter);

  const addProduct = () => {
    const next: PlanMatcherProduct[] = [
      ...products,
      { id: crypto.randomUUID(), name: '', description: '' },
    ];
    setProducts(next);
  };

  const updateProduct = (
    idx: number,
    field: keyof PlanMatcherProduct,
    value: string
  ) => {
    const next = [...products];
    next[idx] = { ...next[idx], [field]: value } as PlanMatcherProduct;
    setProducts(next);
  };

  const removeProduct = (idx: number) => {
    const next = products.filter((_, i) => i !== idx);
    setProducts(next);
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="mb-2 flex items-center justify-between">
          <Label className="text-sm font-medium">Products</Label>
          <Button variant="secondary" size="sm" onClick={addProduct}>
            Add
          </Button>
        </div>
        <div className="space-y-4">
          {products.map((p, idx) => (
            <div key={p.id} className="space-y-2 rounded border p-3">
              <div className="flex items-center gap-2">
                <Input
                  placeholder="Name"
                  value={p.name}
                  onChange={e => updateProduct(idx, 'name', e.target.value)}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeProduct(idx)}
                  aria-label="Remove product"
                >
                  ✕
                </Button>
              </div>
              <Textarea
                placeholder="Description"
                value={p.description}
                onChange={e =>
                  updateProduct(idx, 'description', e.target.value)
                }
              />
              <Input
                placeholder="URL (optional)"
                value={p.url ?? ''}
                onChange={e => updateProduct(idx, 'url', e.target.value)}
              />
              <Input
                placeholder="Image URL (optional)"
                value={p.imageUrl ?? ''}
                onChange={e => updateProduct(idx, 'imageUrl', e.target.value)}
              />
            </div>
          ))}
        </div>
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
