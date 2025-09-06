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
import type { DiagnosticTheme, QuizDraftPayload } from '@aery/types';
import { useCallback, useEffect, useState } from 'react';
import { nanoid } from 'nanoid';

export function DiagnosticThemesModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const current = useQuizDraftStore(s => {
    type DiagnosticLDraft = Extract<
      QuizDraftPayload['L'],
      { quizType: 'diagnostic' }
    >;
    const L = s.draft?.L as DiagnosticLDraft | undefined;
    return L?.quizType === 'diagnostic' ? (L.themes ?? []) : [];
  }) as DiagnosticTheme[];
  const setThemes = useQuizDraftStore(s => s.setDiagnosticThemes);

  const [local, setLocal] = useState<DiagnosticTheme[]>(current);
  // Sync local from store when opened
  useEffect(() => {
    if (open) setLocal(current);
  }, [open, current]);

  const addTheme = useCallback(() => {
    setLocal(prev => [
      ...prev,
      { id: nanoid(12), name: '', description: '', examples: [] },
    ]);
  }, []);

  const updateName = useCallback((idx: number, name: string) => {
    setLocal(prev => {
      const next = [...prev];
      next[idx] = { ...next[idx]!, name };
      return next;
    });
  }, []);

  const updateDescription = useCallback((idx: number, description: string) => {
    setLocal(prev => {
      const next = [...prev];
      next[idx] = { ...next[idx]!, description };
      return next;
    });
  }, []);

  const updateExamples = useCallback(
    (idx: number, examples: Array<string> | undefined) => {
      setLocal(prev => {
        const next = [...prev];
        next[idx] = { ...next[idx]!, examples };
        return next;
      });
    },
    []
  );

  const remove = useCallback((idx: number) => {
    setLocal(prev => prev.filter((_, i) => i !== idx));
  }, []);

  const move = useCallback((idx: number, dir: -1 | 1) => {
    setLocal(prev => {
      const next = [...prev];
      const j = idx + dir;
      if (j < 0 || j >= next.length) return prev;
      [next[idx], next[j]] = [next[j]!, next[idx]!];
      return next;
    });
  }, []);

  const handleSave = useCallback(() => {
    setThemes(local);
    onOpenChange(false);
  }, [local, setThemes, onOpenChange]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[90vw] md:max-w-[900px]">
        <DialogHeader>
          <DialogTitle>Edit Themes</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {local.map((t, idx) => (
              <Card key={t.id} className="space-y-3 p-4">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-medium text-gray-600">
                    Theme {idx + 1}
                  </div>
                  <div className="space-x-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => move(idx, -1)}
                      disabled={idx === 0}
                    >
                      Up
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => move(idx, 1)}
                      disabled={idx === local.length - 1}
                    >
                      Down
                    </Button>
                  </div>
                </div>
                <Input
                  placeholder="Name"
                  value={t.name}
                  onChange={e => updateName(idx, e.target.value)}
                />
                <Textarea
                  placeholder="One-line description"
                  value={t.description}
                  onChange={e => updateDescription(idx, e.target.value)}
                  rows={2}
                />
                <Textarea
                  placeholder="Examples (optional, one per line)"
                  value={(t.examples ?? []).join('\n')}
                  onChange={e =>
                    updateExamples(
                      idx,
                      e.target.value
                        .split('\n')
                        .map(s => s.trim())
                        .filter(Boolean)
                    )
                  }
                  rows={3}
                />
                <div className="flex justify-between">
                  <div className="text-[10px] text-gray-500">ID: {t.id}</div>
                  <Button variant="ghost" size="sm" onClick={() => remove(idx)}>
                    Delete
                  </Button>
                </div>
              </Card>
            ))}
          </div>
          <div className="flex items-center justify-between">
            <Button
              variant="secondary"
              onClick={addTheme}
              disabled={local.length >= 7}
            >
              Add Theme
            </Button>
            <div className="text-xs text-gray-600">
              3–7 required to publish.
            </div>
          </div>
          {(() => {
            const ids = new Set(local.map(t => t.id));
            const canSave =
              local.length >= 3 &&
              local.length <= 7 &&
              ids.size === local.length &&
              local.every(t => t.name.trim().length > 0);
            return (
              <div className="flex justify-end gap-2">
                <Button variant="ghost" onClick={() => onOpenChange(false)}>
                  Cancel
                </Button>
                <Button onClick={handleSave} disabled={!canSave}>
                  Save
                </Button>
              </div>
            );
          })()}
        </div>
      </DialogContent>
    </Dialog>
  );
}
