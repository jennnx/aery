import * as React from 'react';
import type { QuestionRenderModel } from '../models/question-render-model';
import { ChatOptions, type ChatOption } from '@aery/ui/components/chat-options';
import { ChatInput } from '@aery/ui/components/chat-input';
import { ChatSendButton } from '@aery/ui/components/chat-send-button';
import { Button } from '@aery/ui/components/button';
import { ChatMessage } from '@aery/ui/components/chat-message';

export type QuestionComposerProps = {
  model: QuestionRenderModel;
  logoUrl?: string;
  onPick?: (opt: ChatOption) => void; // single pick
  onToggle?: (opt: ChatOption) => void; // multi toggle
  onInputChange?: (value: string) => void; // text/number input
  onSubmit?: () => void;
  onSkip?: () => void;
};

export function QuestionComposer(props: QuestionComposerProps) {
  const { model, logoUrl, onPick, onToggle, onInputChange, onSubmit, onSkip } =
    props;
  const disabled = Boolean(model.disabled);
  const inputReadOnly = Boolean(model.disabled || !model.allowTyping);

  const selectedIds: ReadonlyArray<string> = React.useMemo(() => {
    if (!model.options) return [];
    return model.options.filter(o => o.selected).map(o => o.id);
  }, [model.options]);

  const createInputChangeHandler =
    (readOnly: boolean, onChange?: (value: string) => void) =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (readOnly) return;
      onChange?.(e.target.value);
    };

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

  const OptionsBlock = (props: {
    options: ReadonlyArray<{ id: string; label: string; letter?: string }>;
    onSelect: (opt: ChatOption) => void;
    disabled: boolean;
    orientation?: 'grid' | 'vertical';
    selectedIds?: ReadonlyArray<string>;
  }) => (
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

  const AnswerInput = (props: {
    value: string;
    placeholder?: string;
    readOnly: boolean;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
    describedById?: string;
  }) => (
    <div>
      <ChatInput
        value={props.value}
        onChange={props.onChange}
        placeholder={props.placeholder ?? 'Type your answer'}
        readOnly={props.readOnly}
        onKeyDown={props.onKeyDown}
        aria-describedby={props.describedById}
      />
    </div>
  );

  const SkipAndSendRow = (props: {
    showSkip: boolean;
    canSkip: boolean;
    disabled: boolean;
    canSubmit: boolean;
    preview: boolean;
    onSkip?: () => void;
    onSubmit?: () => void;
    align?: 'between' | 'end';
  }) => (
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

  const renderSingle = () => {
    const handlePick = (opt: ChatOption) => {
      if (disabled) return;
      onPick?.(opt);
    };
    const handleInput = createInputChangeHandler(inputReadOnly, onInputChange);
    const onKeyDown = createEnterSubmitKeyDown(disabled, onSubmit);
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
          value={model.input?.value ?? ''}
          placeholder={model.input?.placeholder}
          readOnly={inputReadOnly}
          onChange={handleInput}
          onKeyDown={onKeyDown}
          describedById={model.hint ? hintId : undefined}
        />
        <SkipAndSendRow
          showSkip
          canSkip={model.canSkip}
          disabled={disabled}
          canSubmit={model.canSubmit}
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
    const handleInput = createInputChangeHandler(inputReadOnly, onInputChange);
    const onKeyDown = createEnterSubmitKeyDown(disabled, onSubmit);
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
          value={model.input?.value ?? ''}
          placeholder={model.input?.placeholder}
          readOnly={inputReadOnly}
          onChange={handleInput}
          onKeyDown={onKeyDown}
          describedById={model.hint ? hintId : undefined}
        />
        <SkipAndSendRow
          showSkip={false}
          canSkip={false}
          disabled={disabled}
          canSubmit={model.canSubmit}
          preview={model.preview}
          onSubmit={onSubmit}
          align="end"
        />
      </div>
    );
  };

  const renderLikert = () => {
    const handleInput = createInputChangeHandler(inputReadOnly, onInputChange);
    const onKeyDown = createEnterSubmitKeyDown(disabled, onSubmit);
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
          value={model.input?.value ?? ''}
          placeholder={model.input?.placeholder}
          readOnly={inputReadOnly}
          onChange={handleInput}
          onKeyDown={onKeyDown}
          describedById={model.hint ? hintId : undefined}
        />
        <SkipAndSendRow
          showSkip
          canSkip={model.canSkip}
          disabled={disabled}
          canSubmit={model.canSubmit}
          preview={model.preview}
          onSkip={onSkip}
          onSubmit={onSubmit}
          align="between"
        />
      </div>
    );
  };

  const renderTextOrNumber = () => {
    const handleInput = createInputChangeHandler(inputReadOnly, onInputChange);
    const onKeyDown = createEnterSubmitKeyDown(disabled, onSubmit);
    return (
      <div
        className="flex flex-col gap-y-4"
        style={{ rowGap: 'calc(1rem * var(--quiz-space-scale, 1))' }}
      >
        <AnswerInput
          value={model.input?.value ?? ''}
          placeholder={model.input?.placeholder}
          readOnly={inputReadOnly}
          onChange={handleInput}
          onKeyDown={onKeyDown}
        />
        <SkipAndSendRow
          showSkip
          canSkip={model.canSkip}
          disabled={disabled}
          canSubmit={model.canSubmit}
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
      <div id={hintId} className="text-muted-foreground py-2 text-center [font-size:calc(0.9375rem_*_var(--quiz-font-scale,1))]">
        {model.hint}
      </div>
    );
  }, [model.hint]);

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
          style={{ rowGap: 'calc(0.25rem * var(--quiz-space-scale, 1))' }}
        >
          <ChatMessage variant="assistant">
            <div className="font-medium">{model.prompt}</div>
          </ChatMessage>
          {modelHint}
        </div>
        <div className="[margin-top:calc(1rem_*_var(--quiz-space-scale,1))]">
          {renderers[model.kind]()}
        </div>
      </div>
    </div>
  );
}
