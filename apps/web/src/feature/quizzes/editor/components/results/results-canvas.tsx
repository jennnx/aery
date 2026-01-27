import { coerceResultsMode } from '@aery/types';
import { Sparkles, Zap } from 'lucide-react';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { CanvasLayout } from '../layout/canvas-layout';
import { SectionHeader } from '../ui/section-header';
import { KnowledgeBaseSection } from './knowledge-base-section';
import { PromptsSection } from './prompts-section';
import { ResultsModeSection } from './results-mode-section';
import { ResultsModelSection } from './results-model-section';
import { SimpleConfigSection } from './simple-config-section';

export default function ResultsCanvas() {
  const storedMode = useQuizDraftStore(s => s.draft?.results?.mode);
  const mode = coerceResultsMode(storedMode);
  const isSimpleMode = mode === 'simple';

  return (
    <CanvasLayout className="max-w-3xl">
      <section
        className="flex h-full w-full flex-col gap-4 @xl:gap-6 @3xl:gap-8"
        aria-label="Results prompt editor"
      >
        <SectionHeader
          icon={isSimpleMode ? Zap : Sparkles}
          pillLabel="Results"
          title={
            isSimpleMode
              ? 'Configure your fast results'
              : 'Tell Aery how to write your personalized results'
          }
          subtitle={
            isSimpleMode
              ? 'Fast mode generates concise, action-focused results with CTAs and resource links.'
              : "The runtime will send this prompt, along with the respondent's answers and your quiz context, to the LLM. Adjust the guidance below to fine-tune the experience."
          }
        />

        <ResultsModeSection />
        <ResultsModelSection />

        {isSimpleMode ? (
          <SimpleConfigSection />
        ) : (
          <>
            <PromptsSection />
            <KnowledgeBaseSection />
          </>
        )}
      </section>
    </CanvasLayout>
  );
}
