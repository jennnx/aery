import { useCallback, useEffect } from 'react';

type UseMagicShortcutsArgs = {
  active: boolean;
  isMac: boolean;
  canSuggest: boolean;
  loading: boolean;
  hasSuggestion: boolean;
  onGenerate: () => void;
  onApply: () => void;
  onReject: () => void;
};

export function useMagicShortcuts({
  active,
  isMac,
  canSuggest,
  loading,
  hasSuggestion,
  onGenerate,
  onApply,
  onReject,
}: UseMagicShortcutsArgs) {
  useEffect(() => {
    if (!active) return;
    const handler = (e: KeyboardEvent) => {
      const mod = isMac ? e.metaKey : e.ctrlKey;
      if (e.key === 'Escape') {
        onReject();
      }
      if (mod && (e.key === 'n' || e.key === 'N')) {
        e.preventDefault();
        if (!loading && canSuggest) onGenerate();
      }
      if (mod && (e.key === 'y' || e.key === 'Y')) {
        e.preventDefault();
        if (hasSuggestion) onApply();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [
    active,
    isMac,
    canSuggest,
    loading,
    hasSuggestion,
    onGenerate,
    onApply,
    onReject,
  ]);

  const handleInstructionKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (!loading && canSuggest) onGenerate();
      }
    },
    [canSuggest, loading, onGenerate]
  );

  return { handleInstructionKeyDown };
}
