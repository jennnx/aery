import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
} from 'react';
import { Button } from '@aery/ui/components/button';

import { LexicalComposer } from '@lexical/react/LexicalComposer';
import { RichTextPlugin } from '@lexical/react/LexicalRichTextPlugin';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { HistoryPlugin } from '@lexical/react/LexicalHistoryPlugin';
import { OnChangePlugin } from '@lexical/react/LexicalOnChangePlugin';
import { MarkdownShortcutPlugin } from '@lexical/react/LexicalMarkdownShortcutPlugin';
import { LexicalErrorBoundary } from '@lexical/react/LexicalErrorBoundary';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';

import { LinkNode } from '@lexical/link';
import { HeadingNode, QuoteNode } from '@lexical/rich-text';
import {
  ListItemNode,
  ListNode,
  INSERT_ORDERED_LIST_COMMAND,
  INSERT_UNORDERED_LIST_COMMAND,
  REMOVE_LIST_COMMAND,
  $isListNode,
} from '@lexical/list';
import { CodeNode, $createCodeNode, $isCodeNode } from '@lexical/code';

import {
  $createParagraphNode,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  FORMAT_TEXT_COMMAND,
  HISTORY_MERGE_TAG,
  CONTROLLED_TEXT_INSERTION_COMMAND,
  PASTE_COMMAND,
  COMMAND_PRIORITY_HIGH,
  SELECTION_CHANGE_COMMAND,
  type EditorState,
} from 'lexical';
import { $setBlocksType } from '@lexical/selection';

import {
  $convertFromMarkdownString,
  $convertToMarkdownString,
  TRANSFORMERS,
} from '@lexical/markdown';

import {
  Bold,
  Italic,
  Underline,
  List as ListIcon,
  ListOrdered,
  Code,
  Code2,
} from 'lucide-react';

// ---------- Theme ----------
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

// ---------- Props ----------
type Props = {
  /** Markdown string (what you store/send to the AI) */
  value: string;
  onChange: (markdown: string) => void;
  /** Hard limit on the Markdown length */
  maxLength?: number;
};

// ---------- Toolbar ----------
type ToolbarButtonProps = {
  onClick: () => void;
  icon: ComponentType<{ className?: string }>;
  label: string;
  active?: boolean;
};

function ToolbarButton({
  onClick,
  icon: Icon,
  label,
  active,
}: ToolbarButtonProps) {
  return (
    <Button
      type="button"
      size="sm"
      variant="ghost"
      className={`h-8 w-8 p-0 ${active ? 'bg-slate-100' : ''}`}
      onClick={onClick}
      aria-label={label}
      aria-pressed={active ? 'true' : 'false'}
      title={label}
    >
      <Icon className="h-4 w-4" />
    </Button>
  );
}

function FormatToolbar() {
  const [editor] = useLexicalComposerContext();

  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);
  const [isUnderline, setIsUnderline] = useState(false);
  const [isCodeInline, setIsCodeInline] = useState(false);
  const [listType, setListType] = useState<'bullet' | 'number' | null>(null);
  const [isCodeBlock, setIsCodeBlock] = useState(false);

  useEffect(() => {
    // Update toolbar state when selection changes or editor updates
    const unregisterUpdate = editor.registerUpdateListener(
      ({ editorState }) => {
        editorState.read(() => {
          const selection = $getSelection();
          if ($isRangeSelection(selection)) {
            setIsBold(selection.hasFormat('bold'));
            setIsItalic(selection.hasFormat('italic'));
            setIsUnderline(selection.hasFormat('underline'));
            setIsCodeInline(selection.hasFormat('code'));

            const top = selection.anchor.getNode().getTopLevelElementOrThrow();
            if ($isListNode(top)) {
              const lt = (top as ListNode).getListType(); // 'bullet' | 'number'
              setListType(lt === 'bullet' || lt === 'number' ? lt : null);
              setIsCodeBlock(false);
            } else if ($isCodeNode(top)) {
              setIsCodeBlock(true);
              setListType(null);
            } else {
              setListType(null);
              setIsCodeBlock(false);
            }
          } else {
            setIsBold(false);
            setIsItalic(false);
            setIsUnderline(false);
            setIsCodeInline(false);
            setListType(null);
            setIsCodeBlock(false);
          }
        });
      }
    );

    const unregisterSelChange = editor.registerCommand(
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
            if ($isListNode(top)) {
              const lt = (top as ListNode).getListType();
              setListType(lt === 'bullet' || lt === 'number' ? lt : null);
              setIsCodeBlock(false);
            } else if ($isCodeNode(top)) {
              setIsCodeBlock(true);
              setListType(null);
            } else {
              setListType(null);
              setIsCodeBlock(false);
            }
          }
        });
        return false;
      },
      COMMAND_PRIORITY_HIGH
    );

    return () => {
      unregisterUpdate();
      unregisterSelChange();
    };
  }, [editor]);

  return (
    <div className="mb-3 flex items-center gap-1 rounded-md border border-slate-200 bg-white p-1 shadow-sm">
      <ToolbarButton
        onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'bold')}
        icon={Bold}
        label="Bold (**)**"
        active={isBold}
      />
      <ToolbarButton
        onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'italic')}
        icon={Italic}
        label="Italic (*)"
        active={isItalic}
      />
      <ToolbarButton
        onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'underline')}
        icon={Underline}
        label="Underline (_)"
        active={isUnderline}
      />
      <div className="mx-1 h-5 w-px bg-slate-200" aria-hidden />
      <ToolbarButton
        onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'code')}
        icon={Code}
        label="Inline code (`)"
        active={isCodeInline}
      />
      <div className="mx-1 h-5 w-px bg-slate-200" aria-hidden />
      <ToolbarButton
        onClick={() =>
          editor.dispatchCommand(INSERT_UNORDERED_LIST_COMMAND, undefined)
        }
        icon={ListIcon}
        label="Bulleted list (- )"
        active={listType === 'bullet'}
      />
      <ToolbarButton
        onClick={() =>
          editor.dispatchCommand(INSERT_ORDERED_LIST_COMMAND, undefined)
        }
        icon={ListOrdered}
        label="Numbered list (1.)"
        active={listType === 'number'}
      />
      <ToolbarButton
        onClick={() => editor.dispatchCommand(REMOVE_LIST_COMMAND, undefined)}
        icon={ListIcon}
        label="Remove list"
        active={listType !== null}
      />
      <div className="mx-1 h-5 w-px bg-slate-200" aria-hidden />
      <ToolbarButton
        onClick={() =>
          editor.update(() => {
            const sel = $getSelection();
            if ($isRangeSelection(sel)) {
              $setBlocksType(sel, () => $createCodeNode());
            }
          })
        }
        icon={Code2}
        label="Code block (```)"
        active={isCodeBlock}
      />
    </div>
  );
}

// ---------- Character limit (blocks typing & paste when exceeding maxLength) ----------
function CharacterLimitPlugin({
  maxLength = Infinity,
}: {
  maxLength?: number;
}) {
  const [editor] = useLexicalComposerContext();
  const currentLenRef = useRef(0);

  useEffect(() => {
    const unUpdate = editor.registerUpdateListener(({ editorState }) => {
      editorState.read(() => {
        const md = $convertToMarkdownString(TRANSFORMERS);
        currentLenRef.current = md.length;
      });
    });

    const blockIfExceeds = (incoming: number) =>
      currentLenRef.current + incoming > maxLength;

    const unType = editor.registerCommand(
      CONTROLLED_TEXT_INSERTION_COMMAND,
      (payload: string | InputEvent) => {
        const text =
          typeof payload === 'string' ? payload : (payload.data ?? '');
        return blockIfExceeds(text.length);
      },
      COMMAND_PRIORITY_HIGH
    );

    const unPaste = editor.registerCommand(
      PASTE_COMMAND,
      (e: ClipboardEvent) => {
        const text = e.clipboardData?.getData('text/plain') ?? '';
        if (blockIfExceeds(text.length)) {
          e.preventDefault();
          return true;
        }
        return false;
      },
      COMMAND_PRIORITY_HIGH
    );

    return () => {
      unUpdate();
      unType();
      unPaste();
    };
  }, [editor, maxLength]);

  return null;
}

// ---------- Inbound/Outbound Markdown bridges ----------
function InboundMarkdownSync({ markdown }: { markdown: string }) {
  const [editor] = useLexicalComposerContext();
  const lastApplied = useRef<string | null>(null);

  useEffect(() => {
    if (!editor) return;

    // Compare with current editor Markdown; if equal, skip.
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
        const next = editorState.read(() =>
          $convertToMarkdownString(TRANSFORMERS)
        );
        if (next !== latest.current) {
          latest.current = next;
          onChange(next);
        }
      }}
    />
  );
}

// ---------- Component ----------
export default function ResultsPromptEditor({
  value,
  onChange,
  maxLength,
}: Props) {
  const initialConfig = useMemo(
    () => ({
      namespace: 'ResultsPromptEditor',
      theme: THEME,
      onError(error: Error) {
        throw error;
      },
      nodes: [
        HeadingNode,
        QuoteNode,
        ListNode,
        ListItemNode,
        CodeNode,
        LinkNode,
      ],
    }),
    []
  );

  return (
    <LexicalComposer initialConfig={initialConfig}>
      <FormatToolbar />
      <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
        <RichTextPlugin
          contentEditable={
            <ContentEditable
              className="min-h-[320px] w-full resize-none px-4 py-3 text-sm leading-6 whitespace-pre-wrap focus:outline-none"
              aria-label="Results prompt"
              spellCheck
            />
          }
          placeholder={
            <div className="pointer-events-none px-4 py-3 text-sm text-slate-400 select-none">
              Draft the instructions the AI should follow. Supports
              **Markdown**: lists, `inline code`, ```code blocks```, and quotes.
            </div>
          }
          ErrorBoundary={LexicalErrorBoundary}
        />

        <HistoryPlugin />
        <MarkdownShortcutPlugin transformers={TRANSFORMERS} />
        {typeof maxLength === 'number' ? (
          <CharacterLimitPlugin maxLength={maxLength} />
        ) : null}

        {/* Markdown round-trip */}
        <OutboundMarkdownOnChange value={value} onChange={onChange} />
        <InboundMarkdownSync markdown={value} />
      </div>
    </LexicalComposer>
  );
}
