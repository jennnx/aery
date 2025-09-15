import * as React from 'react';
import type { QuestionRenderModel } from '../models/question-render-model';
import { ChatOptions, type ChatOption } from '@aery/ui/components/chat-options';
import { ChatInput } from '@aery/ui/components/chat-input';
import { ChatSendButton } from '@aery/ui/components/chat-send-button';
import { Button } from '@aery/ui/components/button';
import { ChatMessage } from '@aery/ui/components/chat-message';

// Extracted stateless components to avoid remounting on each parent render
function OptionsBlock(props: {
  options: ReadonlyArray<{ id: string; label: string; letter?: string }>;
  onSelect: (opt: ChatOption) => void;
  disabled: boolean;
  orientation?: 'grid' | 'vertical';
  selectedIds?: ReadonlyArray<string>;
}) {
  return (
    <div>
      <ChatOptions
        options={props.options}
        onSelect={props.onSelect}
        disabled={props.disabled}
        orientation={props.orientation}
        selectedIds={props.selectedIds}
      />
    </div>
  );
}

function AnswerInput(props: {
  value: string;
  placeholder?: string;
  type?: 'text' | 'number';
  min?: number;
  max?: number;
  step?: number | 'any';
  readOnly: boolean;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  describedById?: string;
}) {
  return (
    <div>
      <ChatInput
        value={props.value}
        onChange={props.onChange}
        type={props.type}
        min={props.min}
        max={props.max}
        step={props.step as unknown as number | string | undefined}
        placeholder={props.placeholder ?? 'Type your answer'}
        readOnly={props.readOnly}
        onKeyDown={props.onKeyDown}
        aria-describedby={props.describedById}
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
}) {
  return (
    <div
      className={
        props.align === 'end'
          ? 'flex items-center justify-end'
          : 'flex items-center justify-between'
      }
    >
      {props.showSkip && props.canSkip ? (
        <Button
          variant="ghost"
          onClick={props.preview ? undefined : props.onSkip}
          className="shrink-0"
          disabled={props.preview ? false : props.disabled}
        >
          Skip
        </Button>
      ) : props.align === 'between' ? (
        <div />
      ) : null}
      <ChatSendButton
        onClick={props.preview ? undefined : props.onSubmit}
        disabled={props.preview ? false : props.disabled || !props.canSubmit}
      />
    </div>
  );
}

export type QuestionComposerProps = {
  model: QuestionRenderModel;
  logoUrl?: string;
  inputValue?: string; // controlled value from parent when provided
  onPick?: (opt: ChatOption) => void; // single pick
  onToggle?: (opt: ChatOption) => void; // multi toggle
  onInputChange?: (value: string) => void; // text/number input
  onSubmit?: () => void;
  onSkip?: () => void;
};

export function QuestionComposer(props: QuestionComposerProps) {
  const {
    model,
    logoUrl,
    inputValue,
    onPick,
    onToggle,
    onInputChange,
    onSubmit,
    onSkip,
  } = props;
  const disabled = Boolean(model.disabled);
  // Allow typing for all kinds except when (single | multi) AND custom input is not allowed.
  // "allowTyping" is only meaningful for single/multi; for other kinds it may be undefined.
  const shouldAllowTyping =
    model.kind === 'single' || model.kind === 'multi'
      ? Boolean(model.allowTyping)
      : true;
  const inputReadOnly = disabled || !shouldAllowTyping;

  const selectedIds: ReadonlyArray<string> = React.useMemo(() => {
    if (!model.options) return [];
    return model.options.filter(o => o.selected).map(o => o.id);
  }, [model.options]);

  const createEnterSubmitKeyDown =
    (isDisabled: boolean, submit?: () => void) =>
    (e: React.KeyboardEvent<HTMLInputElement>) => {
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
    };
    const handleInput = inputReadOnly
      ? () => {}
      : (e: React.ChangeEvent<HTMLInputElement>) => {
          const next = e.target.value;
          onInputChange?.(next);
        };
    const onKeyDown = createEnterSubmitKeyDown(disabled, onSubmit);
    const inputText = (inputValue ?? '').trim();
    const canSubmitLocal =
      Boolean(model.canSubmit) || (shouldAllowTyping && inputText.length > 0);
    return (
      <div
        className="flex flex-col gap-y-4"
        style={{ rowGap: 'calc(1rem * var(--quiz-space-scale, 1))' }}
      >
        <OptionsBlock
          options={model.options ?? []}
          onSelect={handlePick}
          disabled={disabled}
          selectedIds={selectedIds}
        />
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
        <SkipAndSendRow
          showSkip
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
    const canSubmitLocal =
      Boolean(model.canSubmit) || (shouldAllowTyping && inputText.length > 0);
    return (
      <div
        className="flex w-full flex-col gap-y-4"
        style={{ rowGap: 'calc(1rem * var(--quiz-space-scale, 1))' }}
      >
        <OptionsBlock
          options={model.options ?? []}
          onSelect={handleToggle}
          disabled={disabled}
          selectedIds={selectedIds}
        />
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
        <SkipAndSendRow
          showSkip={false}
          canSkip={false}
          disabled={disabled}
          canSubmit={canSubmitLocal}
          preview={model.preview}
          onSubmit={onSubmit}
          align="end"
        />
      </div>
    );
  };

  const renderLikert = () => {
    const handleInput = inputReadOnly
      ? () => {}
      : (e: React.ChangeEvent<HTMLInputElement>) => {
          const next = e.target.value;
          onInputChange?.(next);
        };
    const onKeyDown = createEnterSubmitKeyDown(disabled, onSubmit);
    const inputText = (inputValue ?? '').trim();
    const num = Number(inputText);
    const hasNum = inputText.length > 0 && Number.isFinite(num);
    const minBound = model.input?.min;
    const maxBound = model.input?.max;
    const within =
      hasNum &&
      (minBound === undefined || num >= minBound) &&
      (maxBound === undefined || num <= maxBound);
    const canSubmitLocal = within || model.canSkip;
    const min = model.scale?.min ?? 1;
    const max = model.scale?.max ?? 5;
    const left = model.scale?.leftLabel ?? 'Left';
    const right = model.scale?.rightLabel ?? 'Right';
    const MAX_TICKS = 11;
    const total = Math.max(0, max - min + 1);
    const tickCount = Math.min(MAX_TICKS, total);
    const step = tickCount > 1 ? (max - min) / (tickCount - 1) : 0;
    const values = Array.from(
      { length: tickCount },
      (_, i) => Math.round((min + i * step) * 100) / 100
    );
    return (
      <div
        className="flex flex-col gap-y-4"
        style={{ rowGap: 'calc(1rem * var(--quiz-space-scale, 1))' }}
      >
        <div className="text-foreground flex items-center justify-between">
          {values.map(v => (
            <div key={v} className="flex flex-col items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-gray-300">
                <span className="text-sm">{v}</span>
              </div>
            </div>
          ))}
        </div>
        <div className="text-muted-foreground mt-1 flex justify-between [font-size:calc(0.875rem_*_var(--quiz-font-scale,1))]">
          <span>{left}</span>
          <span>{right}</span>
        </div>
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
        <SkipAndSendRow
          showSkip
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
      <div
        className="flex flex-col gap-y-4"
        style={{ rowGap: 'calc(1rem * var(--quiz-space-scale, 1))' }}
      >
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
        <SkipAndSendRow
          showSkip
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

  const renderers: Record<QuestionRenderModel['kind'], () => React.ReactNode> =
    {
      single: renderSingle,
      multi: renderMulti,
      likert: renderLikert,
      text: renderTextOrNumber,
      number: renderTextOrNumber,
    };

  const hintId = React.useId();
  const modelHint = React.useMemo(() => {
    if (!model.hint) return null;
    return (
      <div
        id={hintId}
        className="text-muted-foreground py-2 text-center [font-size:calc(0.9375rem_*_var(--quiz-font-scale,1))]"
      >
        {model.hint}
      </div>
    );
  }, [model.hint, hintId]);

  return (
    <div
      className={
        'flex w-full flex-col gap-y-4 px-2 ' +
        (logoUrl ? 'justify-between' : 'justify-start')
      }
      style={{ rowGap: 'calc(1rem * var(--quiz-space-scale, 1))' }}
    >
      {logoUrl ? (
        <div className="flex items-center justify-center py-2">
          <img
            src={logoUrl}
            alt="Brand logo"
            className="h-10 object-contain"
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
          />
        </div>
      ) : null}
      <div className="flex flex-col gap-y-4">
        <div
          className="flex flex-col gap-y-1"
          style={{ rowGap: 'calc(0.75rem * var(--quiz-space-scale, 1))' }}
        >
          <ChatMessage variant="assistant">
            <div className="font-medium">{model.prompt}</div>
          </ChatMessage>
          {modelHint}
        </div>
        <div className="mt-4">{renderers[model.kind]()}</div>
      </div>
    </div>
  );
}
