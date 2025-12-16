import { Button } from '@aery/ui/components/button';
import { ChatInput } from '@aery/ui/components/chat-input';
import type { ChatOption } from '@aery/ui/components/chat-options';
import { ChatSendButton } from '@aery/ui/components/chat-send-button';
import { cn } from '@aery/ui/lib/utils';
import { AnimatePresence, motion } from 'motion/react';
import * as React from 'react';
import type { QuestionRenderModel } from '../models/question-render-model';
import { MultipleChoiceOptions } from './multiple-choice-options';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function letterForIndex(index: number): string {
  if (index < LETTERS.length) return LETTERS[index] ?? '';
  const first = Math.floor(index / LETTERS.length) - 1;
  const second = index % LETTERS.length;
  return `${letterForIndex(first)}${letterForIndex(second)}`;
}

// Extracted stateless components to avoid remounting on each parent render
function OptionsBlock(props: {
  options: ReadonlyArray<{ id: string; label: string; letter?: string }>;
  onSelect: (opt: ChatOption) => void;
  disabled: boolean;
  isSingleSelect: boolean;
  selectedIds?: ReadonlyArray<string>;
  messageId: string;
}) {
  const enriched = React.useMemo(
    () =>
      props.options.map((opt, idx) => ({
        id: opt.id,
        label: opt.label,
        letter: opt.letter ?? letterForIndex(idx),
      })),
    [props.options]
  );
  return (
    <MultipleChoiceOptions
      messageId={props.messageId}
      options={enriched}
      onOptionClick={opt => props.onSelect(opt)}
      disabled={props.disabled}
      selectedOptionId={props.isSingleSelect ? props.selectedIds?.[0] : undefined}
      selectedOptionIds={props.isSingleSelect ? undefined : props.selectedIds}
    />
  );
}

function AnswerInput(props: {
  value: string;
  placeholder?: string;
  type?: 'text' | 'number' | 'email';
  min?: number;
  max?: number;
  step?: number | 'any';
  readOnly: boolean;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  describedById?: string;
}) {
  // Map email to text for ChatInput, but use email inputMode for mobile keyboard
  const inputType = props.type === 'email' ? 'text' : props.type;
  const inputMode =
    props.type === 'number' ? 'numeric' : props.type === 'email' ? 'email' : undefined;
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[color-mix(in_oklab,var(--background)_98%,white_2%)] px-2 py-0.5 shadow-[inset_0_1px_0_rgba(15,23,42,0.04)]">
      <ChatInput
        value={props.value}
        onChange={props.onChange}
        type={inputType}
        inputMode={inputMode}
        min={props.min}
        max={props.max}
        step={props.step as unknown as number | string | undefined}
        placeholder={props.placeholder ?? 'Type your answer'}
        readOnly={props.readOnly}
        onKeyDown={props.onKeyDown}
        aria-describedby={props.describedById}
        condensed={true}
        className="h-9 sm:h-7 border-none bg-transparent px-2 sm:px-1.5 py-0.5 text-[16px] sm:text-[calc(0.85rem_*_var(--quiz-font-scale,1))] shadow-none placeholder:text-[16px] sm:placeholder:[font-size:calc(0.83rem_*_var(--quiz-font-scale,1))] focus-visible:ring-0 focus-visible:ring-offset-0"
      />
    </div>
  );
}

function SkipAndSendRow(props: {
  showSkip: boolean;
  canSkip: boolean;
  disabled: boolean;
  canSubmit: boolean;
  preview: boolean;
  onSkip?: () => void;
  onSubmit?: () => void;
  align?: 'between' | 'end';
  centerText?: string;
  showSendButton?: boolean;
}) {
  const shouldShowSendButton = props.showSendButton !== false;
  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-2',
        props.align === 'end' ? 'justify-end' : 'justify-between'
      )}
    >
      {props.showSkip && props.canSkip ? (
        <Button
          variant="ghost"
          onClick={props.preview ? undefined : props.onSkip}
          className="h-7 shrink-0 px-2 text-xs"
          disabled={props.preview ? false : props.disabled}
        >
          Skip
        </Button>
      ) : props.align === 'between' && !props.centerText && shouldShowSendButton ? (
        <div />
      ) : null}
      {props.centerText && (
        <span
          className={cn('text-foreground/60 text-[0.7rem] italic', props.showSkip ? 'pl-2' : '')}
        >
          {props.centerText}
        </span>
      )}
      {shouldShowSendButton ? (
        <ChatSendButton
          onClick={props.preview ? undefined : props.onSubmit}
          disabled={props.preview ? false : props.disabled || !props.canSubmit}
          label={props.align === 'end' ? 'Next' : 'Send'}
          icon="send"
          className="h-7 rounded-[var(--chat-radius-message)] border-0 bg-[var(--primary)] px-3 text-xs font-semibold text-[var(--primary-foreground)] hover:bg-[color-mix(in_oklab,var(--primary)_92%,black_8%)]"
        />
      ) : null}
    </div>
  );
}

export type QuestionComposerProps = {
  model: QuestionRenderModel;
  logoUrl?: string;
  inputValue?: string; // controlled value from parent when provided
  error?: string; // validation error message to display
  onPick?: (opt: ChatOption) => void; // single pick
  onToggle?: (opt: ChatOption) => void; // multi toggle
  onInputChange?: (value: string) => void; // text/number input
  onSubmit?: (value?: string) => void; // optional value to submit directly
  onSkip?: () => void;
};

export function QuestionComposer(props: QuestionComposerProps) {
  const { model, inputValue, error, onPick, onToggle, onInputChange, onSubmit, onSkip } = props;
  const disabled = Boolean(model.disabled);
  // Allow typing for all kinds except when (single | multi) AND custom input is not allowed.
  // "allowTyping" is only meaningful for single/multi; for other kinds it may be undefined.
  const shouldAllowTyping =
    model.kind === 'single' || model.kind === 'multi' ? Boolean(model.allowTyping) : true;
  const inputReadOnly = disabled || !shouldAllowTyping;
  const containerSpacing = React.useMemo(
    () => ({ gap: 'calc(1rem * var(--quiz-space-scale, 1))' }),
    []
  );

  const selectedIds: ReadonlyArray<string> = React.useMemo(() => {
    if (!model.options) return [];
    return model.options.filter(o => o.selected).map(o => o.id);
  }, [model.options]);

  const messageId = React.useId();

  // Keyboard shortcuts: when freeform input is NOT allowed for single/multi,
  // let users press A, B, C... to select. Auto-submit for single.
  React.useEffect(() => {
    if (disabled || model.preview) return;
    const allowShortcuts = model.kind === 'single' || model.kind === 'multi';
    if (!allowShortcuts) return;
    const opts = model.options ?? [];
    const letterToIndex: Record<string, number> = {};
    for (let i = 0; i < opts.length; i++) {
      const letter = letterForIndex(i).toUpperCase();
      const key = letter.charAt(0);
      if (!(key in letterToIndex)) letterToIndex[key] = i;
    }
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName.toLowerCase();
        const typing = tag === 'input' || tag === 'textarea' || target.isContentEditable;
        if (typing) return;
      }
      const idx = letterToIndex[e.key.toUpperCase()];
      if (idx === undefined) return;
      const opt = opts[idx];
      if (!opt) return;
      e.preventDefault();
      const chosen: ChatOption = { id: opt.id, label: opt.label } as ChatOption;
      if (model.kind === 'single') {
        onPick?.(chosen);
        onSubmit?.();
      } else {
        onToggle?.(chosen);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [disabled, model.preview, model.kind, model.options, onPick, onToggle, onSubmit]);

  // Keyboard shortcuts for Likert: press 1-9 to select that value
  // Only enabled if all values in the scale are integers 1-9
  React.useEffect(() => {
    if (disabled || model.preview || model.kind !== 'likert') return;
    const min = model.scale?.min ?? 1;
    const max = model.scale?.max ?? 5;
    const range = max - min + 1;

    // Only enable keyboard shortcuts if the range is 1-9
    if (range < 1 || range > 9 || min < 1 || max > 9) return;

    // Check that all values in the scale are integers
    const allIntegers = Number.isInteger(min) && Number.isInteger(max);
    if (!allIntegers) return;

    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName.toLowerCase();
        const typing = tag === 'input' || tag === 'textarea' || target.isContentEditable;
        if (typing) return;
      }

      // Check if pressed key is a digit 1-9
      const digit = Number.parseInt(e.key, 10);
      if (Number.isNaN(digit) || digit < 1 || digit > 9) return;

      // Check if digit is within the scale range
      if (digit < min || digit > max) return;

      e.preventDefault();
      const value = String(digit);
      onInputChange?.(value);
      onSubmit?.(value); // Pass value directly to avoid state race condition
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [disabled, model.preview, model.kind, model.scale, onInputChange, onSubmit]);

  const createEnterSubmitKeyDown =
    (isDisabled: boolean, submit?: () => void) => (e: React.KeyboardEvent<HTMLInputElement>) => {
      const ne = e.nativeEvent as KeyboardEvent;
      if (ne && typeof ne.isComposing === 'boolean' && ne.isComposing) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        if (isDisabled) return;
        submit?.();
      }
    };

  const renderSingle = () => {
    const handlePick = (opt: ChatOption) => {
      if (disabled) return;
      onPick?.(opt);
      if (!model.preview) onSubmit?.();
    };
    const handleInput = inputReadOnly
      ? () => {}
      : (e: React.ChangeEvent<HTMLInputElement>) => {
          const next = e.target.value;
          onInputChange?.(next);
        };
    const onKeyDown = createEnterSubmitKeyDown(disabled, onSubmit);
    const inputText = (inputValue ?? '').trim();
    const canSubmitLocal = Boolean(model.canSubmit) || (shouldAllowTyping && inputText.length > 0);
    return (
      <div className="flex flex-col" style={containerSpacing}>
        <OptionsBlock
          options={model.options ?? []}
          onSelect={handlePick}
          disabled={disabled}
          isSingleSelect={true}
          selectedIds={selectedIds}
          messageId={messageId}
        />
        {shouldAllowTyping ? (
          <AnswerInput
            value={inputValue ?? ''}
            placeholder={model.input?.placeholder}
            type={model.input?.type}
            min={model.input?.min}
            max={model.input?.max}
            step={model.input?.step}
            readOnly={inputReadOnly}
            onChange={handleInput}
            onKeyDown={onKeyDown}
            describedById={model.hint ? hintId : undefined}
          />
        ) : null}
        {error && (
          <p className="text-[0.8rem] text-red-600" role="alert">
            {error}
          </p>
        )}
        <SkipAndSendRow
          showSkip={true}
          canSkip={model.canSkip}
          disabled={disabled}
          canSubmit={canSubmitLocal}
          preview={model.preview}
          onSkip={onSkip}
          onSubmit={onSubmit}
          align="between"
          showSendButton={shouldAllowTyping}
        />
      </div>
    );
  };

  const renderMulti = () => {
    const handleToggle = (opt: ChatOption) => {
      if (disabled) return;
      onToggle?.(opt);
    };
    const handleInput = inputReadOnly
      ? () => {}
      : (e: React.ChangeEvent<HTMLInputElement>) => {
          const next = e.target.value;
          onInputChange?.(next);
        };
    const onKeyDown = createEnterSubmitKeyDown(disabled, onSubmit);
    const inputText = (inputValue ?? '').trim();
    // For multi questions, prioritize model.canSubmit (which checks selected options)
    // Only allow submission via input text if custom input is allowed
    const canSubmitLocal = Boolean(model.canSubmit) || (shouldAllowTyping && inputText.length > 0);

    // Build helper text based on maxSelections
    const maxSelections = model.kind === 'multi' ? model.validation?.maxSelections : undefined;
    const centerText =
      maxSelections !== undefined ? `Select up to ${maxSelections}` : 'Select all that apply';

    return (
      <div className="flex w-full flex-col" style={containerSpacing}>
        <OptionsBlock
          options={model.options ?? []}
          onSelect={handleToggle}
          disabled={disabled}
          isSingleSelect={false}
          selectedIds={selectedIds}
          messageId={messageId}
        />
        {shouldAllowTyping ? (
          <AnswerInput
            value={inputValue ?? ''}
            placeholder={model.input?.placeholder}
            type={model.input?.type}
            min={model.input?.min}
            max={model.input?.max}
            step={model.input?.step}
            readOnly={inputReadOnly}
            onChange={handleInput}
            onKeyDown={onKeyDown}
            describedById={model.hint ? hintId : undefined}
          />
        ) : null}
        {error && (
          <p className="text-[0.8rem] text-red-600" role="alert">
            {error}
          </p>
        )}
        <SkipAndSendRow
          showSkip={true}
          canSkip={model.canSkip}
          disabled={disabled}
          canSubmit={canSubmitLocal}
          preview={model.preview}
          onSkip={onSkip}
          onSubmit={onSubmit}
          align="between"
          centerText={centerText}
        />
      </div>
    );
  };

  const renderLikert = () => {
    const canSubmitLocal = true; // auto-submit on click; keep skip enabled
    const min = model.scale?.min ?? 1;
    const max = model.scale?.max ?? 5;
    const left = model.scale?.leftLabel ?? 'Left';
    const right = model.scale?.rightLabel ?? 'Right';
    const MaxTicks = 11;
    const total = Math.max(0, max - min + 1);
    const tickCount = Math.min(MaxTicks, total);
    const step = tickCount > 1 ? (max - min) / (tickCount - 1) : 0;
    const values = Array.from(
      { length: tickCount },
      (_, i) => Math.round((min + i * step) * 100) / 100
    );
    return (
      <div className="flex flex-col" style={containerSpacing}>
        <div className="bg-card rounded-md border border-[var(--border)] p-4 shadow-sm">
          <div className="text-foreground/80 flex items-center justify-between gap-2 text-sm">
            {values.map(v => (
              <button
                key={v}
                type="button"
                className="flex flex-1 flex-col items-center gap-2.5"
                onClick={() => {
                  if (disabled) return;
                  const value = String(v);
                  onInputChange?.(value);
                  if (!model.preview) onSubmit?.(value); // Pass value directly to avoid state race condition
                }}
              >
                <div className="text-foreground/70 flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border)] bg-[color-mix(in_oklab,var(--background)_96%,white_4%)] text-[12px] font-semibold transition-colors duration-150 hover:border-[var(--chat-accent)]">
                  {v}
                </div>
                {values.length <= 7 ? (
                  <div className="h-px w-full rounded-full bg-[var(--border)]/70" />
                ) : null}
              </button>
            ))}
          </div>
          <div className="text-foreground/60 mt-3 flex justify-between text-[0.85rem]">
            <span>{left}</span>
            <span>{right}</span>
          </div>
        </div>
        {error && (
          <p className="text-[0.8rem] text-red-600" role="alert">
            {error}
          </p>
        )}
        <SkipAndSendRow
          showSkip={true}
          canSkip={model.canSkip}
          disabled={disabled}
          canSubmit={canSubmitLocal}
          preview={model.preview}
          onSkip={onSkip}
          onSubmit={onSubmit}
          align="between"
          showSendButton={false}
        />
      </div>
    );
  };

  const renderTextOrNumber = () => {
    const handleInput = inputReadOnly
      ? () => {}
      : (e: React.ChangeEvent<HTMLInputElement>) => {
          const next = e.target.value;
          onInputChange?.(next);
        };
    const onKeyDown = createEnterSubmitKeyDown(disabled, onSubmit);
    const inputText = (inputValue ?? '').trim();
    const isNumKind = model.kind === 'number';
    let canSubmitLocal = inputText.length > 0 || model.canSkip;
    if (isNumKind && inputText.length > 0) {
      const num = Number(inputText);
      const hasNum = Number.isFinite(num);
      const min = model.input?.min;
      const max = model.input?.max;
      const integerOnly = model.input?.step === 1;
      const within =
        hasNum &&
        (min === undefined || num >= min) &&
        (max === undefined || num <= max) &&
        (!integerOnly || Number.isInteger(num));
      canSubmitLocal = within || model.canSkip;
    }
    return (
      <div className="flex flex-col" style={containerSpacing}>
        <AnswerInput
          value={inputValue ?? ''}
          placeholder={model.input?.placeholder}
          type={model.input?.type}
          min={model.input?.min}
          max={model.input?.max}
          step={model.input?.step}
          readOnly={inputReadOnly}
          onChange={handleInput}
          onKeyDown={onKeyDown}
        />
        {error && (
          <p className="text-[0.8rem] text-red-600" role="alert">
            {error}
          </p>
        )}
        <SkipAndSendRow
          showSkip={true}
          canSkip={model.canSkip}
          disabled={disabled}
          canSubmit={canSubmitLocal}
          preview={model.preview}
          onSkip={onSkip}
          onSubmit={onSubmit}
          align="between"
        />
      </div>
    );
  };

  const renderers: Record<QuestionRenderModel['kind'], () => React.ReactNode> = {
    single: renderSingle,
    multi: renderMulti,
    likert: renderLikert,
    text: renderTextOrNumber,
    number: renderTextOrNumber,
  };

  const hintId = React.useId();
  return (
    <div className="flex w-full flex-col">
      {model.hint ? (
        <p id={hintId} className="sr-only">
          {model.hint}
        </p>
      ) : null}

      <AnimatePresence initial={false} mode="popLayout">
        <motion.div
          key={model.kind}
          layout={true}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.15, ease: 'easeOut' }}
          className="pb-4 min-h-0 flex-shrink-0 rounded-none border-0 bg-transparent p-0 shadow-none sm:rounded-[calc(var(--radius-lg))] sm:border sm:border-[var(--border)] sm:bg-[color-mix(in_oklab,var(--background)_98%,white_2%)] sm:p-3 sm:shadow-sm"
          style={{
            rowGap: 'calc(0.75rem * var(--quiz-space-scale, 1))',
          }}
        >
          {renderers[model.kind]()}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
