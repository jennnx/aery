import { Textarea } from '@aery/ui/components/textarea';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { CanvasSection } from '../ui/canvas-section';

export function CustomInstructionsSection() {
  const customInstructions = useQuizDraftStore(s => s.draft?.results?.customInstructions ?? '');
  const setCustomInstructions = useQuizDraftStore(s => s.setCustomInstructions);

  return (
    <CanvasSection
      title="Prompt"
      subtitle="Additional guidance for the LLM when generating personalized results"
    >
      <Textarea
        rows={4}
        className="resize-none"
        value={customInstructions}
        onChange={e => setCustomInstructions(e.target.value)}
        placeholder="Add custom instructions for result generation..."
      />
    </CanvasSection>
  );
}
