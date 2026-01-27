import { Field, FieldDescription, FieldLabel } from '@aery/ui/components/field';
import { Textarea } from '@aery/ui/components/textarea';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { CanvasSection } from '../ui/canvas-section';
import { LinksSection } from './links-section';

/**
 * Configuration section for Fast (simple) mode.
 * Shows output instructions and links - no documents or images.
 */
export function SimpleConfigSection() {
  const customInstructions = useQuizDraftStore(s => s.draft?.results?.customInstructions ?? '');
  const setCustomInstructions = useQuizDraftStore(s => s.setCustomInstructions);

  return (
    <>
      <CanvasSection
        title="Output Instructions"
        subtitle="Tell the LLM what to generate for fast results"
      >
        <Field>
          <FieldLabel className="sr-only">Output Instructions</FieldLabel>
          <FieldDescription className="mb-2">
            Describe what kind of result the AI should generate, including tone, structure, and any
            CTAs to include.
          </FieldDescription>
          <Textarea
            rows={4}
            className="resize-none"
            value={customInstructions}
            onChange={e => setCustomInstructions(e.target.value)}
            placeholder="e.g., Generate a personalized recommendation based on the user's answers. Keep the tone professional but friendly, and always include a CTA to book a demo."
          />
        </Field>
      </CanvasSection>

      <CanvasSection
        title="Links for CTAs & Resources"
        subtitle="These links will be used for CTA buttons and resource links in your results"
      >
        <LinksSection />
      </CanvasSection>
    </>
  );
}
