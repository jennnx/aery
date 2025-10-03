import { useMemo } from 'react';
import DesignControls from '@/components/editor/canvas/design-controls';
import { BuildPreview } from './build-preview';
import type { Question } from '@aery/types';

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
    <div className="grid h-full w-full gap-6 lg:grid-cols-[minmax(0,1fr)_480px] 2xl:grid-cols-[minmax(0,1fr)_560px]">
      <section className="border-border/40 flex h-full flex-col overflow-hidden rounded-3xl border bg-white/70 p-6 shadow-[0px_16px_48px_rgba(15,23,42,0.08)] backdrop-blur">
        <header className="border-border/30 flex flex-col gap-2 border-b pb-4">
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
        <div className="mt-4 flex-1 overflow-y-auto pr-1">
          <DesignControls />
        </div>
        <div className="border-border/30 mt-6 rounded-2xl border bg-white/60 p-3 shadow-sm lg:hidden">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-800">Preview</h3>
            <span className="text-xs text-slate-500">Live</span>
          </div>
          <div className="border-border/20 rounded-xl border">
            <BuildPreview question={sampleQuestion} />
          </div>
        </div>
      </section>

      <aside className="border-border/40 hidden h-full min-h-0 flex-col overflow-hidden rounded-3xl border bg-white/60 p-4 shadow-[0px_24px_80px_rgba(15,23,42,0.12)] backdrop-blur lg:flex">
        <div className="mb-4 flex items-center justify-between px-2">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-slate-800">
              Live Preview
            </h3>
            <p className="text-xs text-slate-500">
              All theme tweaks render instantly.
            </p>
          </div>
        </div>
        <div className="border-border/30 flex-1 overflow-hidden rounded-2xl border bg-white/70">
          <BuildPreview question={sampleQuestion} index={0} total={1} />
          <BuildPreview question={sampleQuestion} index={0} total={1} />
        </div>
      </aside>
    </div>
  );
}
