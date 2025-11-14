import { RESULT_PROMPT_MAX_LENGTH } from '@aery/types';
import { useCallback } from 'react';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { CanvasSection } from '../ui/canvas-section';
import ResultsPromptEditor from './results-prompt-editor';

export function ResultsPromptSection() {
  const quizId = useQuizDraftStore(s => s.quizId);
  const results = useQuizDraftStore(s => s.draft?.results);
  const outputInstructions = results?.outputInstructions ?? '';
  const setOutputInstructions = useQuizDraftStore(s => s.setOutputInstructions);

  const charactersUsed = outputInstructions.length;

  const handlePromptChange = useCallback(
    (value: string) => {
      setOutputInstructions(value);
    },
    [setOutputInstructions]
  );

  return (
    <CanvasSection
      title="Output Instructions"
      subtitle="Describe what kind of result the AI should generate (structure, length, emphasis)"
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span>
            {charactersUsed}/{RESULT_PROMPT_MAX_LENGTH} characters
          </span>
        </div>
        <div className="relative">
          <ResultsPromptEditor
            key={quizId}
            value={outputInstructions}
            onChange={handlePromptChange}
            maxLength={RESULT_PROMPT_MAX_LENGTH}
            disabled={false}
          />
        </div>
      </div>
    </CanvasSection>
  );
}
