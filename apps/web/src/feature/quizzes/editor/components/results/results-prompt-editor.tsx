import { MarkdownEditor } from '../ui/markdown-editor';

type Props = {
  /** Markdown string (what you store/send to the AI) */
  value: string;
  onChange: (markdown: string) => void;
  /** Hard limit on the Markdown length */
  maxLength?: number;
  disabled?: boolean;
};

export default function ResultsPromptEditor({ value, onChange, maxLength, disabled }: Props) {
  return (
    <MarkdownEditor
      value={value}
      onChange={onChange}
      namespace="ResultsPromptEditor"
      ariaLabel="Results prompt"
      contentClassName="min-h-[320px]"
      maxLength={maxLength}
      editable={!disabled}
      placeholder={
        <div className="pointer-events-none px-4 py-3 text-sm text-slate-400 select-none">
          Draft the instructions the AI should follow. Supports **Markdown**: lists, `inline code`,
          ```code blocks```, and quotes.
        </div>
      }
    />
  );
}
