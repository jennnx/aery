import { useMemo } from 'react';
import DesignControls from './design-controls';
import { BuildPreview } from '../ui/build-preview';
import type { Question } from '@aery/types';
import { CanvasLayout } from '../layout/canvas-layout';
import { SectionHeader } from '../ui/section-header';
import { Palette } from 'lucide-react';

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
          <div className="mt-6 pr-1">
            <DesignControls />
          </div>
          <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm lg:hidden">
            <BuildPreview question={sampleQuestion} />
          </div>
        </section>

        {/* Preview (Right) - Sticky positioned to stay in place while scrolling */}
        <aside className="sticky top-0 hidden h-[calc(100vh-12rem)] w-full max-w-[40%] flex-shrink-0 self-start lg:flex lg:w-[480px] lg:max-w-none 2xl:w-[560px]">
          <div className="h-full w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <BuildPreview question={sampleQuestion} index={0} total={1} />
          </div>
        </aside>
      </div>
    </CanvasLayout>
  );
}
