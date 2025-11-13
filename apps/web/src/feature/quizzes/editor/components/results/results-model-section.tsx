import { coerceResultsModel, type ResultsModel } from '@aery/types';
import { Field, FieldLabel } from '@aery/ui/components/field';
import { Select } from '@aery/ui/components/select';
import { useMemo } from 'react';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import {
  getResultsModelOption,
  RESULTS_MODEL_OPTIONS,
} from '@/feature/quizzes/editor/lib/results-model-options';
import { CanvasSection } from '../ui/canvas-section';

export function ResultsModelSection() {
  const storedModel = useQuizDraftStore(s => s.draft?.results?.model);
  const setResultsModel = useQuizDraftStore(s => s.setResultsModel);
  const model = coerceResultsModel(storedModel);

  const option = useMemo(() => getResultsModelOption(model), [model]);

  return (
    <CanvasSection title="LLM" subtitle="Pick which model generates the quiz result">
      <Field className="space-y-2">
        <FieldLabel className="text-sm font-semibold">Model</FieldLabel>
        <Select.Root value={model} onValueChange={(value: ResultsModel) => setResultsModel(value)}>
          <Select.Trigger className="w-full justify-start rounded-lg border bg-white px-4 py-3 text-left hover:bg-slate-50">
            <div className="flex items-center gap-3">
              <img src={option.logoSrc} alt={`${option.label} logo`} className="h-5 w-5" />
              <span className="font-medium">{option.label}</span>
            </div>
          </Select.Trigger>
          <Select.Portal>
            <Select.Positioner side="bottom" align="start">
              <Select.Popup className="w-[320px] p-1">
                {RESULTS_MODEL_OPTIONS.map(opt => (
                  <Select.Item key={opt.value} value={opt.value} className="rounded-lg p-3">
                    <div className="flex items-center gap-3 text-left">
                      <img src={opt.logoSrc} alt={`${opt.label} logo`} className="h-5 w-5" />
                      <div className="flex flex-col">
                        <span className="font-medium">{opt.label}</span>
                        <span className="text-xs text-slate-500">{opt.snippet}</span>
                      </div>
                    </div>
                  </Select.Item>
                ))}
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>
      </Field>
    </CanvasSection>
  );
}
