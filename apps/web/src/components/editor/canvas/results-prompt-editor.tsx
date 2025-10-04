import { MarkdownEditor } from '../markdown-editor';

type Props = {
  /** Markdown string (what you store/send to the AI) */
  value: string;
  onChange: (markdown: string) => void;
  /** Hard limit on the Markdown length */
  maxLength?: number;
};

export default function ResultsPromptEditor({ value, onChange, maxLength }: Props) {
  return (
    <MarkdownEditor
      value={value}
      onChange={onChange}
      namespace="ResultsPromptEditor"
      ariaLabel="Results prompt"
      contentClassName="min-h-[320px]"
      maxLength={maxLength}
      placeholder={
        <div className="pointer-events-none select-none px-4 py-3 text-sm text-slate-400">
          Draft the instructions the AI should follow. Supports **Markdown**:
          lists, `inline code`, ```code blocks```, and quotes.
        </div>
      }
    />
  );
}
