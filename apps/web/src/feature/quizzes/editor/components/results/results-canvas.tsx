import {
  DEFAULT_RESULTS_KNOBS,
  DEFAULT_RESULTS_PROMPT,
  RESULT_PROMPT_MAX_LENGTH,
} from '@aery/types';
import { Button } from '@aery/ui/components/button.tsx';
import { Sparkles } from 'lucide-react';
import { useMemo } from 'react';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { CanvasLayout } from '../layout/canvas-layout.tsx';
import { CanvasSection } from '../ui/canvas-section.tsx';
import { SectionHeader } from '../ui/section-header.tsx';
import ResultsPromptEditor from './results-prompt-editor.tsx';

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
        className="flex h-full w-full flex-col gap-4 @xl:gap-6 @3xl:gap-8"
        aria-label="Results prompt editor"
      >
        <SectionHeader
          icon={Sparkles}
          pillLabel="Results"
          title="Tell Aery how to write your personalized results"
          subtitle={
            "The runtime will send this prompt, along with the respondent's answers and your quiz context, to the LLM. Edit any section below or reset back to the starter template at any time."
          }
        />

        <CanvasSection
          title="Results prompt"
          subtitle="Write clear, concise instructions. The runtime will combine this with answers and context."
          actions={
            <Button variant="ghost" size="sm" onClick={resetPrompt}>
              Reset template
            </Button>
          }
        >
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
              Keep the XML blocks so the AI can understand each part of your instructions. Feel free
              to add new blocks if you need extra structure.
            </p>
          </div>
        </CanvasSection>
      </section>
    </CanvasLayout>
  );
}
