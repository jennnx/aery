import { useMemo } from 'react';
import DesignControls from '@/components/editor/canvas/design-controls';
import { BuildPreview } from './build-preview';
import type { Question } from '@aery/types';
import { CanvasLayout } from './canvas-layout';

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
      <div className="grid h-full w-full gap-6 lg:grid-cols-[minmax(0,1fr)_480px] 2xl:grid-cols-[minmax(0,1fr)_560px]">
        <section className="flex h-full flex-col overflow-hidden">
          <header className="flex flex-col gap-2">
            <span className="text-[0.75rem] font-semibold tracking-[0.18em] text-slate-500 uppercase">
              Design
            </span>
            <div>
              <h2 className="text-xl font-semibold text-slate-900">
                Theme & Appearance
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Adjust colors, typography, and spacing. Live preview updates on
                the right.
              </p>
            </div>
          </header>
          <div className="mt-6 flex-1 overflow-y-auto pr-1">
            <DesignControls />
          </div>
          <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm lg:hidden">
            <BuildPreview question={sampleQuestion} />
          </div>
        </section>

        <aside className="hidden h-full min-h-0 flex-col overflow-hidden lg:flex">
          <div className="h-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <BuildPreview question={sampleQuestion} index={0} total={1} />
          </div>
        </aside>
      </div>
    </CanvasLayout>
  );
}
