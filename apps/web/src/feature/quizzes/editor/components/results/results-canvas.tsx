import { Sparkles } from 'lucide-react';
import { CanvasLayout } from '../layout/canvas-layout';
import { SectionHeader } from '../ui/section-header';
import { KnowledgeBaseSection } from './knowledge-base-section';
import { PromptsSection } from './prompts-section';
import { ResultsModelSection } from './results-model-section';

export default function ResultsCanvas() {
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
            "The runtime will send this prompt, along with the respondent's answers and your quiz context, to the LLM. Adjust the guidance below to fine-tune the experience."
          }
        />

        <ResultsModelSection />
        <PromptsSection />
        <KnowledgeBaseSection />
      </section>
    </CanvasLayout>
  );
}
