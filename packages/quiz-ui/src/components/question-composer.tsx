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

  const renderControls = () => {
    if (model.kind === 'single') {
      const options: Array<ChatOption> = (model.options ?? []).map(o => ({
        id: o.id,
        label: o.label,
      }));
      const handlePick = (opt: ChatOption) => {
        if (disabled) return;
        onPick?.(opt);
      };
      return (
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <ChatOptions
              options={options}
              onSelect={handlePick}
              disabled={disabled}
            />
          </div>
          {model.canSkip ? (
            <Button
              variant="ghost"
              onClick={onSkip}
              className="shrink-0"
              disabled={disabled}
            >
              Skip
            </Button>
          ) : null}
        </div>
      );
    }

    if (model.kind === 'multi') {
      const options: Array<ChatOption> = (model.options ?? []).map(o => ({
        id: o.id,
        label: o.label,
      }));
      const handleToggle = (opt: ChatOption) => {
        if (disabled) return;
        onToggle?.(opt);
      };
      return (
        <div className="flex w-full items-end gap-3">
          <div className="flex-1">
            <ChatOptions
              options={options}
              onSelect={handleToggle}
              disabled={disabled}
            />
          </div>
          <ChatSendButton
            onClick={onSubmit}
            disabled={disabled || !model.canSubmit}
          />
        </div>
      );
    }

    if (model.kind === 'likert') {
      const options: Array<ChatOption> = (model.options ?? []).map(o => ({
        id: o.id,
        label: o.label,
      }));
      const handlePick = (opt: ChatOption) => {
        if (disabled) return;
        onPick?.(opt);
      };
      return (
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <ChatOptions
              options={options}
              onSelect={handlePick}
              orientation="grid"
              disabled={disabled}
            />
          </div>
          {model.canSkip ? (
            <Button
              variant="ghost"
              onClick={onSkip}
              className="shrink-0"
              disabled={disabled}
            >
              Skip
            </Button>
          ) : null}
        </div>
      );
    }

    if (model.kind === 'text' || model.kind === 'number') {
      const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (disabled) return;
        onInputChange?.(e.target.value);
      };
      const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        const ne = e.nativeEvent as KeyboardEvent;
        if (ne && typeof ne.isComposing === 'boolean' && ne.isComposing) return;
        if (e.key === 'Enter') {
          e.preventDefault();
          if (disabled) return;
          onSubmit?.();
        }
      };
      return (
        <div className="flex items-center gap-3">
          <ChatInput
            value={model.input?.value ?? ''}
            onChange={handleInput}
            placeholder={model.input?.placeholder ?? 'Type your answer'}
            readOnly={disabled}
            onKeyDown={onKeyDown}
          />
          <ChatSendButton
            onClick={onSubmit}
            disabled={disabled || !model.canSubmit}
          />
        </div>
      );
    }

    return null;
  };

  return (
    <div className="w-full space-y-4">
      <ChatMessage variant="assistant">
        <div className="font-medium">{model.prompt}</div>
        {model.hint ? (
          <div className="text-muted-foreground mt-1 text-xs">{model.hint}</div>
        ) : null}
      </ChatMessage>
      {renderControls()}
      {footer}
    </div>
  );
}
