import { Button } from '@aery/ui/components/button';
import { Input } from '@aery/ui/components/input';
import { Wand2 } from 'lucide-react';
import { type ReactNode, useMemo, useRef, useState } from 'react';
import { useOperatingSystem } from '../../../../../hooks/use-operating-system';
import { useMagicShortcuts } from '../../hooks/use-magic-shortcuts';
import { MagicDiffPreview } from './magic-diff-preview.tsx';

export type FieldEditPopoverContentProps = {
  canSuggest: boolean;
  loading: boolean;
  currentValue: string;
  suggestion: string | null;
  instruction: string;
  onInstructionChange: (value: string) => void;
  onGenerate: () => void;
  onApply: () => void;
  onReject: () => void;
  tokenLabel?: ReactNode;
  instructionPlaceholder?: string;
};

export function FieldEditPopoverContent({
  canSuggest,
  loading,
  currentValue,
  suggestion,
  instruction,
  onInstructionChange,
  onGenerate,
  onApply,
  onReject,
  tokenLabel = '0',
  instructionPlaceholder = 'e.g. Make this punchier, keep tone friendly',
}: FieldEditPopoverContentProps) {
  const { isMac, formatModShortcut } = useOperatingSystem();
  const hasSuggestion = useMemo(
    () => suggestion != null && suggestion.trim().length > 0,
    [suggestion]
  );
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [internalInstruction, setInternalInstruction] = useState(instruction);
  const shortcut = useMemo(
    () => ({ generate: formatModShortcut('n'), apply: formatModShortcut('y') }),
    [formatModShortcut]
  );
  const { handleInstructionKeyDown } = useMagicShortcuts({
    active: true,
    isMac,
    canSuggest,
    loading,
    hasSuggestion,
    onGenerate,
    onApply,
    onReject,
  });

  return (
    <div className="bg-background">
      <div className="mb-3 space-y-2">
        <div className="text-sm font-medium">Magic Edit</div>
        <div className="text-muted-foreground text-xs">
          How should we change this?
        </div>
        <div className="relative">
          <Input
            ref={inputRef}
            value={internalInstruction}
            onChange={e => {
              setInternalInstruction(e.target.value);
              onInstructionChange(e.target.value);
            }}
            placeholder={instructionPlaceholder}
            className="placeholder:text-muted-foreground"
            onKeyDown={handleInstructionKeyDown}
          />
        </div>
      </div>

      {hasSuggestion ? (
        <div className="space-y-2">
          <div className="text-muted-foreground text-xs">Preview</div>
          <MagicDiffPreview before={currentValue} after={suggestion!} />
          <div className="flex justify-end gap-2 py-3">
            <Button variant="outline" size="sm" onClick={onReject}>
              <span className="inline-flex items-center gap-2">
                <span>Reject</span>
                <span className="text-muted-foreground rounded border px-1 py-0.5 text-[10px]">
                  Esc
                </span>
              </span>
            </Button>
            <Button size="sm" onClick={onApply}>
              <span className="inline-flex items-center gap-2">
                <span>Apply</span>
                <span className="rounded border px-1 py-0.5 text-[10px]">
                  {shortcut.apply}
                </span>
              </span>
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex justify-end">
          <Button
            size="sm"
            onClick={onGenerate}
            disabled={!canSuggest || loading}
          >
            {loading ? (
              'Generating…'
            ) : (
              <span className="inline-flex items-center justify-center gap-2">
                <span>Generate</span>
                <div className="inline-flex items-center gap-1">
                  <Wand2 className="h-4 w-4" />
                  {tokenLabel && <span className="">{tokenLabel}</span>}
                </div>
              </span>
            )}
          </Button>
        </div>
      )}
    </div>
  );
}
