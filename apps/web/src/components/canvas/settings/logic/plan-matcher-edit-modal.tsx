import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@aery/ui/components/dialog';
import { Button } from '@aery/ui/components/button';
import { Input } from '@aery/ui/components/input';
import { Textarea } from '@aery/ui/components/textarea';
import { Card } from '@aery/ui/components/card';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import type { PlanMatcherProduct } from '@aery/types';
import { useCallback } from 'react';

export function PlanMatcherEditModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const products = useQuizDraftStore(s =>
    s.draft?.L?.quizType === 'product-plan-matcher'
      ? (s.draft.L.products ?? [])
      : []
  ) as PlanMatcherProduct[];
  const setProducts = useQuizDraftStore(s => s.setPlanMatcherProducts);

  const addProduct = useCallback(() => {
    const next: PlanMatcherProduct[] = [
      ...products,
      { id: crypto.randomUUID(), name: '', description: '' },
    ];
    setProducts(next);
  }, [products, setProducts]);

  const updateProduct = useCallback(
    (idx: number, field: keyof PlanMatcherProduct, value: string) => {
      const next = [...products];
      next[idx] = { ...next[idx], [field]: value } as PlanMatcherProduct;
      setProducts(next);
    },
    [products, setProducts]
  );

  const removeProduct = useCallback(
    (idx: number) => {
      const next = products.filter((_, i) => i !== idx);
      setProducts(next);
    },
    [products, setProducts]
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[90vw] md:max-w-[900px]">
        <DialogHeader>
          <DialogTitle>Edit Products</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {products.map((p, idx) => (
              <Card key={p.id} className="space-y-3 p-4">
                <div className="bg-muted relative h-32 w-full overflow-hidden rounded">
                  {p.imageUrl ? (
                    <img
                      src={p.imageUrl}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="text-muted-foreground flex h-full w-full items-center justify-center text-xs">
                      No image
                    </div>
                  )}
                  {/* TODO: support image uploads */}
                </div>
                <Input
                  placeholder="Name"
                  value={p.name}
                  onChange={e => updateProduct(idx, 'name', e.target.value)}
                />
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
                <div className="flex justify-end">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeProduct(idx)}
                  >
                    Delete
                  </Button>
                </div>
              </Card>
            ))}
          </div>
          <Button variant="secondary" onClick={addProduct}>
            Add Product
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
