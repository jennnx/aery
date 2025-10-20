import { Button } from '@aery/ui/components/button';
import { cn } from '@aery/ui/lib/utils';
import { $createCodeNode, $isCodeNode, CodeNode } from '@lexical/code';
import { LinkNode } from '@lexical/link';
import { ListItemNode, ListNode } from '@lexical/list';
import {
  $convertFromMarkdownString,
  $convertToMarkdownString,
  TRANSFORMERS,
} from '@lexical/markdown';
import { LexicalComposer } from '@lexical/react/LexicalComposer';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { LexicalErrorBoundary } from '@lexical/react/LexicalErrorBoundary';
import { HistoryPlugin } from '@lexical/react/LexicalHistoryPlugin';
import { MarkdownShortcutPlugin } from '@lexical/react/LexicalMarkdownShortcutPlugin';
import { OnChangePlugin } from '@lexical/react/LexicalOnChangePlugin';
import { RichTextPlugin } from '@lexical/react/LexicalRichTextPlugin';
import { HeadingNode, QuoteNode } from '@lexical/rich-text';
import { $setBlocksType } from '@lexical/selection';
import {
  $createParagraphNode,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  COMMAND_PRIORITY_HIGH,
  CONTROLLED_TEXT_INSERTION_COMMAND,
  type EditorState,
  FORMAT_TEXT_COMMAND,
  HISTORY_MERGE_TAG,
  PASTE_COMMAND,
  SELECTION_CHANGE_COMMAND,
} from 'lexical';
import { Bold, Code, Code2, Italic, Underline } from 'lucide-react';
import { type ComponentType, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';

type ToolbarButtonProps = {
  onClick: () => void;
  icon: ComponentType<{ className?: string }>;
  label: string;
  active?: boolean;
  disabled?: boolean;
};

type CharacterLimitPluginProps = {
  maxLength?: number;
};

type MarkdownEditorProps = {
  value: string;
  onChange: (markdown: string) => void;
  namespace: string;
  placeholder?: ReactNode;
  ariaLabel?: string;
  contentClassName?: string;
  className?: string;
  maxLength?: number;
  editable?: boolean;
};

const THEME = {
  paragraph: 'mb-2',
  heading: {
    h1: 'text-2xl font-semibold mb-2',
    h2: 'text-xl font-semibold mb-2',
    h3: 'text-lg font-semibold mb-2',
  },
  quote: 'border-l-4 border-indigo-200 pl-3 italic text-slate-600 mb-2',
  list: {
    ul: 'mb-2 list-disc pl-5',
    ol: 'mb-2 list-decimal pl-5',
    listitem: 'mb-1',
  },
  text: {
    bold: 'font-semibold',
    italic: 'italic',
    underline: 'underline',
    code: 'rounded bg-slate-100 px-1 py-0.5 font-mono text-xs text-slate-700',
  },
  code: 'block rounded bg-slate-900 p-3 font-mono text-sm text-slate-100 overflow-x-auto',
};

function ToolbarButton({ onClick, icon: Icon, label, active, disabled }: ToolbarButtonProps) {
  return (
    <Button
      type="button"
      size="sm"
      variant="ghost"
      className={cn('h-8 w-8 p-0', active && 'bg-slate-100')}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={active ? 'true' : 'false'}
      title={label}
    >
      <Icon className="h-4 w-4" />
    </Button>
  );
}

function FormatToolbar({ disabled }: { disabled?: boolean }) {
  const [editor] = useLexicalComposerContext();

  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);
  const [isUnderline, setIsUnderline] = useState(false);
  const [isCodeInline, setIsCodeInline] = useState(false);
  const [isCodeBlock, setIsCodeBlock] = useState(false);

  useEffect(() => {
    const unregisterUpdate = editor.registerUpdateListener(({ editorState }) => {
      editorState.read(() => {
        const selection = $getSelection();
        if ($isRangeSelection(selection)) {
          setIsBold(selection.hasFormat('bold'));
          setIsItalic(selection.hasFormat('italic'));
          setIsUnderline(selection.hasFormat('underline'));
          setIsCodeInline(selection.hasFormat('code'));

          const top = selection.anchor.getNode().getTopLevelElementOrThrow();
          setIsCodeBlock($isCodeNode(top));
        } else {
          setIsBold(false);
          setIsItalic(false);
          setIsUnderline(false);
          setIsCodeInline(false);
          setIsCodeBlock(false);
        }
      });
    });

    const unregisterSelection = editor.registerCommand(
      SELECTION_CHANGE_COMMAND,
      () => {
        const state = editor.getEditorState();
        state.read(() => {
          const selection = $getSelection();
          if ($isRangeSelection(selection)) {
            setIsBold(selection.hasFormat('bold'));
            setIsItalic(selection.hasFormat('italic'));
            setIsUnderline(selection.hasFormat('underline'));
            setIsCodeInline(selection.hasFormat('code'));
            const top = selection.anchor.getNode().getTopLevelElementOrThrow();
            setIsCodeBlock($isCodeNode(top));
          }
        });
        return false;
      },
      COMMAND_PRIORITY_HIGH
    );

    return () => {
      unregisterUpdate();
      unregisterSelection();
    };
  }, [editor]);

  return (
    <div
      className={cn(
        'mb-3 flex items-center gap-1 rounded-md border border-slate-200 bg-white p-1 shadow-sm',
        disabled && 'pointer-events-none opacity-50'
      )}
      aria-disabled={disabled ? 'true' : undefined}
    >
      <ToolbarButton
        onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'bold')}
        icon={Bold}
        label="Bold (**)**"
        active={isBold}
        disabled={disabled}
      />
      <ToolbarButton
        onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'italic')}
        icon={Italic}
        label="Italic (*)"
        active={isItalic}
        disabled={disabled}
      />
      <ToolbarButton
        onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'underline')}
        icon={Underline}
        label="Underline (_)"
        active={isUnderline}
        disabled={disabled}
      />
      <div className="mx-1 h-5 w-px bg-slate-200" aria-hidden={true} />
      <ToolbarButton
        onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'code')}
        icon={Code}
        label="Inline code (`)"
        active={isCodeInline}
        disabled={disabled}
      />
      <ToolbarButton
        onClick={() =>
          editor.update(() => {
            const selection = $getSelection();
            if ($isRangeSelection(selection)) {
              $setBlocksType(selection, () => $createCodeNode());
            }
          })
        }
        icon={Code2}
        label="Code block (```)"
        active={isCodeBlock}
        disabled={disabled}
      />
    </div>
  );
}

function CharacterLimitPlugin({ maxLength = Number.POSITIVE_INFINITY }: CharacterLimitPluginProps) {
  const [editor] = useLexicalComposerContext();
  const currentLengthRef = useRef(0);

  useEffect(() => {
    const unregisterUpdate = editor.registerUpdateListener(({ editorState }) => {
      editorState.read(() => {
        const markdown = $convertToMarkdownString(TRANSFORMERS);
        currentLengthRef.current = markdown.length;
      });
    });

    const exceedsLimit = (incoming: number) => currentLengthRef.current + incoming > maxLength;

    const unregisterTyping = editor.registerCommand(
      CONTROLLED_TEXT_INSERTION_COMMAND,
      (payload: string | InputEvent) => {
        const text = typeof payload === 'string' ? payload : (payload.data ?? '');
        return exceedsLimit(text.length);
      },
      COMMAND_PRIORITY_HIGH
    );

    const unregisterPaste = editor.registerCommand(
      PASTE_COMMAND,
      (event: ClipboardEvent) => {
        const text = event.clipboardData?.getData('text/plain') ?? '';
        if (exceedsLimit(text.length)) {
          event.preventDefault();
          return true;
        }
        return false;
      },
      COMMAND_PRIORITY_HIGH
    );

    return () => {
      unregisterUpdate();
      unregisterTyping();
      unregisterPaste();
    };
  }, [editor, maxLength]);

  return null;
}

function InboundMarkdownSync({ markdown }: { markdown: string }) {
  const [editor] = useLexicalComposerContext();
  const lastApplied = useRef<string | null>(null);

  useEffect(() => {
    if (!editor) return;

    let current = '';
    editor.getEditorState().read(() => {
      current = $convertToMarkdownString(TRANSFORMERS);
    });
    if (current === (markdown ?? '')) return;
    if (lastApplied.current === markdown) return;

    editor.update(
      () => {
        const root = $getRoot();
        root.clear();
        const text = markdown ?? '';
        if (text.trim().length > 0) {
          $convertFromMarkdownString(text, TRANSFORMERS);
        } else {
          root.append($createParagraphNode());
        }
      },
      { tag: HISTORY_MERGE_TAG }
    );

    lastApplied.current = markdown;
  }, [editor, markdown]);

  return null;
}

function OutboundMarkdownOnChange({
  value,
  onChange,
}: {
  value: string;
  onChange: (markdown: string) => void;
}) {
  const latest = useRef(value);

  useEffect(() => {
    latest.current = value;
  }, [value]);

  return (
    <OnChangePlugin
      onChange={(editorState: EditorState) => {
        const next = editorState.read(() => $convertToMarkdownString(TRANSFORMERS));
        if (next !== latest.current) {
          latest.current = next;
          onChange(next);
        }
      }}
    />
  );
}

function EditableStatePlugin({ editable }: { editable: boolean }) {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    editor.setEditable(editable);
  }, [editor, editable]);

  return null;
}

export function MarkdownEditor({
  value,
  onChange,
  namespace,
  placeholder,
  ariaLabel = 'Rich text editor',
  contentClassName,
  className,
  maxLength,
  editable = true,
}: MarkdownEditorProps) {
  const initialConfig = useMemo(
    () => ({
      namespace,
      theme: THEME,
      onError(error: Error) {
        throw error;
      },
      nodes: [HeadingNode, QuoteNode, ListNode, ListItemNode, CodeNode, LinkNode],
    }),
    [namespace]
  );
  const placeholderElement =
    placeholder === null || placeholder === undefined ? null : <div>{placeholder}</div>;

  return (
    <LexicalComposer initialConfig={initialConfig}>
      <FormatToolbar disabled={!editable} />
      <div className={cn('rounded-lg border border-slate-200 bg-white shadow-sm', className)}>
        <RichTextPlugin
          contentEditable={
            <ContentEditable
              className={cn(
                'w-full resize-none px-4 py-3 text-sm leading-6 whitespace-pre-wrap focus:outline-none',
                contentClassName
              )}
              aria-label={ariaLabel}
              aria-readonly={editable ? undefined : 'true'}
              aria-disabled={editable ? undefined : 'true'}
              spellCheck={editable}
            />
          }
          placeholder={placeholderElement}
          ErrorBoundary={LexicalErrorBoundary}
        />
        <EditableStatePlugin editable={editable} />
        <HistoryPlugin />
        <MarkdownShortcutPlugin transformers={TRANSFORMERS} />
        {typeof maxLength === 'number' ? <CharacterLimitPlugin maxLength={maxLength} /> : null}
        <OutboundMarkdownOnChange value={value} onChange={onChange} />
        <InboundMarkdownSync markdown={value} />
      </div>
    </LexicalComposer>
  );
}
