import { Card } from '@aery/ui/components/card';
import { Button } from '@aery/ui/components/button';
import { Label } from '@aery/ui/components/label';
import { Textarea } from '@aery/ui/components/textarea';
import { useState } from 'react';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import type { DiagnosticLogic } from '@aery/types';
import { DiagnosticThemesModal } from '@/components/editor/settings/logic/diagnostic-themes-modal';

export default function DiagnosticCanvas() {
  const draft = useQuizDraftStore(s => s.draft);
  const setInstruction = useQuizDraftStore(s => s.setDiagnosticInstruction);
  const [open, setOpen] = useState(false);
  const L = draft?.L as DiagnosticLogic | undefined;
  if (L?.quizType !== 'diagnostic') return null;
  const instruction: string = L.instruction ?? '';
  const themeCount = L.themes?.length ?? 0;

  return (
    <section
      aria-labelledby="diagnostic-canvas-heading"
      className="w-full max-w-md space-y-4 text-left"
    >
      <h2 id="diagnostic-canvas-heading" className="sr-only">
        Logic canvas — Diagnostic
      </h2>
      <div className="text-xs font-semibold text-gray-500">
        Diagnostic Settings
      </div>

      <Card className="space-y-3 p-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-medium">Themes</div>
            <div className="text-xs text-gray-600">
              Define 3–7 problem themes.
            </div>
          </div>
          <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
            Edit Themes ({themeCount})
          </Button>
        </div>
      </Card>

      <Card className="space-y-2 p-4">
        <Label className="text-xs" htmlFor="diagnostic-instruction">
          Instruction (optional)
        </Label>
        <Textarea
          id="diagnostic-instruction"
          placeholder="Optional plain-English nudge to guide the analysis"
          value={instruction}
          onChange={e => setInstruction(e.target.value)}
          rows={3}
          maxLength={4000}
          aria-describedby="diagnostic-instruction-hint"
        />
        <div
          id="diagnostic-instruction-hint"
          className="text-[10px] text-gray-500"
        >
          Up to 4000 characters.
        </div>
      </Card>

      <DiagnosticThemesModal open={open} onOpenChange={setOpen} />
    </section>
  );
}
