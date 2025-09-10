import * as React from 'react';
import type { QuestionRenderModel } from '../models/question-render-model';
import { ChatOptions, type ChatOption } from '@aery/ui/components/chat-options';
import { ChatInput } from '@aery/ui/components/chat-input';
import { ChatSendButton } from '@aery/ui/components/chat-send-button';
import { Button } from '@aery/ui/components/button';
import { ChatMessage } from '@aery/ui/components/chat-message';

export type QuestionComposerProps = {
  model: QuestionRenderModel;
  onPick?: (opt: ChatOption) => void; // single/likert pick
  onToggle?: (opt: ChatOption) => void; // multi toggle
  onInputChange?: (value: string) => void; // text/number input
  onSubmit?: () => void;
  onSkip?: () => void;
  footer?: React.ReactNode; // slot for extra controls
};

export function QuestionComposer(props: QuestionComposerProps) {
  const { model, onPick, onToggle, onInputChange, onSubmit, onSkip, footer } =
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
  }) => (
    <div>
      <ChatInput
        value={props.value}
        onChange={props.onChange}
        placeholder={props.placeholder ?? 'Type your answer'}
        readOnly={props.readOnly}
        onKeyDown={props.onKeyDown}
      />
    </div>
  );

  const SkipAndSendRow = (props: {
    showSkip: boolean;
    canSkip: boolean;
    disabled: boolean;
    canSubmit: boolean;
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
          onClick={props.onSkip}
          className="shrink-0"
          disabled={props.disabled}
        >
          Skip
        </Button>
      ) : props.align === 'between' ? (
        <div />
      ) : null}
      <ChatSendButton
        onClick={props.onSubmit}
        disabled={props.disabled || !props.canSubmit}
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
      <div className="space-y-3">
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
        />
        <SkipAndSendRow
          showSkip
          canSkip={model.canSkip}
          disabled={disabled}
          canSubmit={model.canSubmit}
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
      <div className="w-full space-y-3">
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
        />
        <SkipAndSendRow
          showSkip={false}
          canSkip={false}
          disabled={disabled}
          canSubmit={model.canSubmit}
          onSubmit={onSubmit}
          align="end"
        />
      </div>
    );
  };

  const renderLikert = () => {
    const handlePick = (opt: ChatOption) => {
      if (disabled) return;
      onPick?.(opt);
    };
    const handleInput = createInputChangeHandler(inputReadOnly, onInputChange);
    const onKeyDown = createEnterSubmitKeyDown(disabled, onSubmit);
    return (
      <div className="space-y-3">
        <OptionsBlock
          options={model.options ?? []}
          onSelect={handlePick}
          disabled={disabled}
          orientation="grid"
          selectedIds={selectedIds}
        />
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
      <div className="space-y-3">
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

  return (
    <div className="w-full space-y-4">
      <ChatMessage variant="assistant">
        <div className="font-medium">{model.prompt}</div>
        {model.hint ? (
          <div className="text-muted-foreground mt-1 text-xs">{model.hint}</div>
        ) : null}
      </ChatMessage>
      {renderers[model.kind]()}
      {footer}
    </div>
  );
}
