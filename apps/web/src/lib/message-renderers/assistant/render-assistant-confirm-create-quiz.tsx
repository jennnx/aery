import type { ReactNode } from 'react';
import type { AeryUIMessage } from '@aery/types/ai';
import ConfirmCreateQuizCard from '../../../components/new-quiz/confirm-create-quiz-card';

export type AssistantConfirmCreateQuizRenderOptions = {
  assistantLogoSrc?: string;
  messageContentClassName?: string;
  /** Called when user confirms creation */
  onConfirm: (toolCallId: string) => void;
  /** Called when user wants to edit details */
  onEdit: (toolCallId: string) => void;
};

/**
 * Render assistant confirmation UI for the `createQuizFromDetails` tool call.
 * Shows the shortMessage as a normal assistant message, then a confirmation card
 * containing the summary and fullDetails with Confirm/Edit actions.
 */
export function renderAssistantConfirmCreateQuiz(
  message: AeryUIMessage,
  options: AssistantConfirmCreateQuizRenderOptions
): ReactNode {
  if (message.role !== 'assistant') return null;
  const parts = message.parts ?? [];

  const nodes: Array<ReactNode> = [];

  const renderConfirmationUI = (args: {
    callId: string;
    shortMessage: string;
    summary: string;
    fullDetails: string;
    disabled: boolean;
    selected?: 'confirm' | 'edit';
  }) => (
    <ConfirmCreateQuizCard
      key={`${args.callId}-confirm`}
      callId={args.callId}
      shortMessage={args.shortMessage}
      summary={args.summary}
      fullDetails={args.fullDetails}
      disabled={args.disabled}
      selected={args.selected}
      onConfirm={options.onConfirm}
      onEdit={options.onEdit}
      assistantLogoSrc={options?.assistantLogoSrc}
      messageContentClassName={options?.messageContentClassName}
    />
  );

  for (const part of parts) {
    if (part.type !== 'tool-createQuizFromDetails') continue;
    const callId = part.toolCallId;

    switch (part.state) {
      case 'input-streaming': {
        nodes.push(
          <div
            key={`${callId}-loading`}
            className="text-muted-foreground ml-11 text-sm"
          >
            Loading confirmation request...
          </div>
        );
        break;
      }
      case 'input-available': {
        const input = part.input as {
          shortMessage?: string;
          summary?: string;
          fullDetails?: string;
        };
        nodes.push(
          renderConfirmationUI({
            callId,
            shortMessage:
              typeof input?.shortMessage === 'string' ? input.shortMessage : '',
            summary: typeof input?.summary === 'string' ? input.summary : '',
            fullDetails:
              typeof input?.fullDetails === 'string' ? input.fullDetails : '',
            disabled: false,
          })
        );
        break;
      }
      case 'output-available': {
        const input = part.input as {
          shortMessage?: string;
          summary?: string;
          fullDetails?: string;
        };
        const output = part.output as unknown;
        const selected: 'confirm' | 'edit' | undefined =
          output === 'confirmed'
            ? 'confirm'
            : output === 'edit'
              ? 'edit'
              : undefined;
        nodes.push(
          renderConfirmationUI({
            callId,
            shortMessage:
              typeof input?.shortMessage === 'string' ? input.shortMessage : '',
            summary: typeof input?.summary === 'string' ? input.summary : '',
            fullDetails:
              typeof input?.fullDetails === 'string' ? input.fullDetails : '',
            disabled: true,
            selected,
          })
        );
        break;
      }
      case 'output-error': {
        nodes.push(
          <div
            key={`${callId}-error`}
            className="text-destructive ml-11 text-sm"
          >
            Error: {part.errorText}
          </div>
        );
        break;
      }
    }
  }

  if (nodes.length === 0) return null;
  return <div>{nodes}</div>;
}

export type { AssistantConfirmCreateQuizRenderOptions as ConfirmCreateQuizRenderOptions };
