import { RESULT_PROMPT_MAX_LENGTH } from '@aery/types';
import { Field, FieldDescription, FieldLabel } from '@aery/ui/components/field';
import { Textarea } from '@aery/ui/components/textarea';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { CanvasSection } from '../ui/canvas-section';

export function PromptsSection() {
  const outputInstructions = useQuizDraftStore(s => s.draft?.results?.outputInstructions ?? '');
  const customInstructions = useQuizDraftStore(s => s.draft?.results?.customInstructions ?? '');
  const setOutputInstructions = useQuizDraftStore(s => s.setOutputInstructions);
  const setCustomInstructions = useQuizDraftStore(s => s.setCustomInstructions);

  return (
    <CanvasSection title="Prompts" subtitle="Configure prompts for generating personalized results">
      <div className="space-y-6">
        <Field>
          <FieldLabel className="text-sm font-semibold">Output Instructions</FieldLabel>
          <FieldDescription>Tell the LLM what to generate and how to structure it</FieldDescription>
          <div className="relative">
            <Textarea
              rows={6}
              className="resize-none"
              value={outputInstructions}
              onChange={e => setOutputInstructions(e.target.value)}
              placeholder="Describe what kind of result the AI should generate..."
              maxLength={RESULT_PROMPT_MAX_LENGTH}
            />
          </div>
        </Field>

        <Field>
          <FieldLabel className="text-sm font-semibold">Additional Instructions</FieldLabel>
          <FieldDescription>
            Everything else, like tone, length, or anything else you want the AI to do
          </FieldDescription>
          <div className="relative">
            <Textarea
              rows={6}
              className="resize-none"
              value={customInstructions}
              onChange={e => setCustomInstructions(e.target.value)}
              placeholder="Add additional instructions for result generation..."
            />
          </div>
        </Field>
      </div>
    </CanvasSection>
  );
}
