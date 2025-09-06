import { useState } from 'react';
import { Card } from '@aery/ui/components/card';
import { Button } from '@aery/ui/components/button';
import { Label } from '@aery/ui/components/label';
import { Textarea } from '@aery/ui/components/textarea';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import type { DiagnosticTheme, QuizDraftPayload } from '@aery/types';
import { DiagnosticThemesModal } from './diagnostic-themes-modal';

type DiagnosticLDraft = Extract<QuizDraftPayload['L'], { quizType: 'diagnostic' }>;
const isDiagnosticL = (
  l: QuizDraftPayload['L'] | undefined
): l is DiagnosticLDraft => l?.quizType === 'diagnostic';

export function DiagnosticSettings() {
  const draft = useQuizDraftStore(s => s.draft);
  const L = draft?.L;
  if (!isDiagnosticL(L)) return null;
  const DL = L;
  const themes: Array<DiagnosticTheme> = DL.themes ?? [];
  const instruction: string = DL.instruction ?? '';
  const setInstruction = useQuizDraftStore(s => s.setDiagnosticInstruction);

  const [open, setOpen] = useState(false);
  const themeCount = themes.length;

  return (
    <div className="space-y-4">
      <div className="text-xs font-semibold text-gray-500">Diagnostic Settings</div>

      <Card className="space-y-3 p-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-medium">Themes</div>
            <div className="text-xs text-gray-600">Define 3–7 problem themes.</div>
          </div>
          <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
            Edit Themes ({themeCount})
          </Button>
        </div>
      </Card>

      <Card className="space-y-2 p-4">
        <Label className="text-xs" htmlFor="diagnostic-instruction">Instruction (optional)</Label>
        <Textarea
          id="diagnostic-instruction"
          placeholder="Optional plain-English nudge to guide the analysis"
          value={instruction}
          onChange={e => setInstruction(e.target.value)}
          rows={3}
          maxLength={4000}
          aria-describedby="diagnostic-instruction-hint"
        />
        <div id="diagnostic-instruction-hint" className="text-[10px] text-gray-500">Up to 4000 characters.</div>
      </Card>

      <DiagnosticThemesModal open={open} onOpenChange={setOpen} />
    </div>
  );
}

