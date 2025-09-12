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

  // Synthesize a faux question index for header consistency
  useMemo(() => 0, []);

  return (
    <div className="flex h-full w-full flex-col gap-4 md:gap-6">
      {/* Two-column content */}
      <div className="flex min-h-0 flex-1 gap-4 md:gap-6">
        {/* Editor (Left) */}
        <div className="mx-auto h-full max-w-sm flex-1 overflow-auto px-6 md:max-w-2xl">
          <div className="pb-4">
            <div>
              <div className="text-muted-foreground mb-1 text-xs font-medium tracking-wide">
                Design
              </div>
              <div className="text-base font-semibold">Theme & Appearance</div>
            </div>
          </div>
          <DesignControls />
        </div>
        {/* Preview (Right) */}
        <div className="h-full w-full max-w-[40%] flex-shrink-0 rounded-xl border shadow">
          <BuildPreview question={sampleQuestion} />
        </div>
      </div>
    </div>
  );
}
