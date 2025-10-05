import { useMemo } from 'react';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import ResultsPromptEditor from '@/components/editor/canvas/results-prompt-editor';
import {
  DEFAULT_RESULTS_KNOBS,
  DEFAULT_RESULTS_PROMPT,
  RESULT_PROMPT_MAX_LENGTH,
} from '@aery/types';
import { Button } from '@aery/ui/components/button';
import { Sparkles } from 'lucide-react';
import { CanvasLayout } from './canvas-layout';

export default function ResultsCanvas() {
  const results = useQuizDraftStore(s => s.draft?.results);
  const quizId = useQuizDraftStore(s => s.quizId);
  const prompt = results?.prompt ?? DEFAULT_RESULTS_PROMPT;
  const knobs = results?.knobs ?? DEFAULT_RESULTS_KNOBS;
  const setPrompt = useQuizDraftStore(s => s.setResultsPrompt);
  const resetPrompt = useQuizDraftStore(s => s.resetResultsPrompt);

  const charactersUsed = useMemo(() => prompt.length, [prompt]);

  return (
    <CanvasLayout className="max-w-3xl">
      <section
        className="flex h-full w-full flex-col gap-6"
        aria-label="Results prompt editor"
      >
        <header className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-600">
            <Sparkles className="h-3 w-3" /> Results Prompt
          </div>
          <div>
            <h1 className="text-xl font-semibold text-slate-900">
              Tell Aery how to write your personalized results
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              The runtime will send this prompt, along with the
              respondent&apos;s answers and your quiz context, to the LLM. Edit
              any section below or reset back to the starter template at any
              time.
            </p>
          </div>
        </header>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className="rounded-full bg-slate-100 px-3 py-1 font-medium">
            Tone: {knobs.tone}
          </span>
          <span className="rounded-full bg-slate-100 px-3 py-1 font-medium">
            Length: {knobs.length}
          </span>
          <span>
            {charactersUsed}/{RESULT_PROMPT_MAX_LENGTH} characters
          </span>
        </div>

        <ResultsPromptEditor
          key={quizId}
          value={prompt}
          onChange={setPrompt}
          maxLength={RESULT_PROMPT_MAX_LENGTH}
        />

        <div className="flex items-center justify-between text-xs text-slate-500">
          <p>
            Keep the XML blocks so the AI can understand each part of your
            instructions. Feel free to add new blocks if you need extra
            structure.
          </p>
          <Button variant="ghost" size="sm" onClick={resetPrompt}>
            Reset template
          </Button>
        </div>
      </section>
    </CanvasLayout>
  );
}
