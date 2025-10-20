import { Palette } from 'lucide-react';
import { useSelectedQuestion } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { CanvasLayout } from '../layout/canvas-layout';
import { BuildPreview } from '../ui/build-preview';
import { SectionHeader } from '../ui/section-header';
import DesignControls from './design-controls';

export default function DesignCanvas() {
  const selected = useSelectedQuestion();

  return (
    <CanvasLayout>
      <div className="flex h-full w-full gap-8">
        <section className="flex h-full flex-1 flex-col">
          <SectionHeader
            icon={Palette}
            pillLabel="Design"
            title="Theme & Appearance"
            subtitle="Adjust colors, typography, and spacing. Live preview updates on the right."
          />
          <div className="@xl:mt-6 mt-4 pr-1 @3xl:mt-8">
            <DesignControls />
          </div>
        </section>

        {/* Preview (Right) - Sticky positioned to stay in place while scrolling */}
        <aside className="sticky top-12 hidden h-[calc(100vh-12rem)] w-full max-w-[40%] flex-shrink-0 self-start lg:flex lg:w-[480px] lg:max-w-none 2xl:w-[560px]">
          <div className="h-full w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            {selected ? (
              <BuildPreview question={selected.question} index={selected.index} />
            ) : (
              <div className="flex h-full w-full items-center justify-center px-6 text-center text-sm text-gray-500">
                Please create or select a question to see its design preview.
              </div>
            )}
          </div>
        </aside>
      </div>
    </CanvasLayout>
  );
}
