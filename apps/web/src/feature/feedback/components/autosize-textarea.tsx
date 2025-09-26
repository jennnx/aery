import { useCallback, useRef, useState } from 'react';

type AutosizeTextareaProps = {
  value: string;
  onChange: (next: string) => void;
  onPaste?: (e: React.ClipboardEvent<HTMLTextAreaElement>) => void;
  placeholder?: string;
  minRows?: number;
  maxRows?: number;
};

export default function AutosizeTextarea(props: AutosizeTextareaProps) {
  const {
    value,
    onChange,
    onPaste,
    placeholder,
    minRows = 3,
    maxRows = 10,
  } = props;
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [rows, setRows] = useState(minRows);

  const recalc = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.rows = minRows;
    const lineHeight = parseInt(getComputedStyle(el).lineHeight || '20', 10);
    const nextRows = Math.min(
      maxRows,
      Math.max(minRows, Math.ceil(el.scrollHeight / lineHeight))
    );
    setRows(nextRows);
  }, [maxRows, minRows]);

  return (
    <textarea
      ref={textareaRef}
      className="border-input placeholder:text-muted-foreground focus-visible:ring-ring flex w-full rounded-md border bg-transparent px-3 py-2 text-base shadow-sm focus-visible:ring-1 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
      rows={rows}
      placeholder={placeholder}
      value={value}
      onPaste={onPaste}
      onChange={e => {
        onChange(e.target.value);
        requestAnimationFrame(recalc);
      }}
      onInput={recalc}
    />
  );
}
