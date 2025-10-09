import type { Question } from '@aery/types';
import { Palette } from 'lucide-react';
import { useMemo } from 'react';
import { CanvasLayout } from '../layout/canvas-layout.tsx';
import { BuildPreview } from '../ui/build-preview.tsx';
import { SectionHeader } from '../ui/section-header.tsx';
import DesignControls from './design-controls.tsx';

export default function DesignCanvas() {
  const sampleQuestion: Question = {
    id: 'design-sample-q',
    type: 'single',
    prompt:
      'Sphinx of black quartz, judge my vow. Pack my box with five dozen liquor jugs. The quick brown fox jumps over the lazy dog. This long prompt showcases various glyphs, weights, and spacing to preview typography.',
    required: true,
    allowCustomInput: false,
    options: [
      { id: 'opt-a', label: 'Option Alpha' },
      { id: 'opt-b', label: 'Option Bravo' },
      { id: 'opt-c', label: 'Option Charlie' },
      { id: 'opt-d', label: 'Option Delta' },
    ],
  };

  useMemo(() => 0, []);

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
            <BuildPreview question={sampleQuestion} index={0} total={1} />
          </div>
        </aside>
      </div>
    </CanvasLayout>
  );
}
