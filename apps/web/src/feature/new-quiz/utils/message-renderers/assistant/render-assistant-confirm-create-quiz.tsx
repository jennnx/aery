import type { ReactNode } from 'react';
import type { NewQuizIdeaMessage } from '../../../hooks/use-create-new-quiz-idea-chat';
import ConfirmCreateQuizCard from '../../../components/confirm-create-quiz-card';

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
export function renderAssistantConfirmCreateQuizPart(
  message: NewQuizIdeaMessage,
  part: NewQuizIdeaMessage['parts'][number],
  index: number,
  options: AssistantConfirmCreateQuizRenderOptions
): ReactNode {
  if (message.role !== 'assistant') return null;
  if (part.type !== 'tool-createQuizFromDetailsTool') return null;

  const renderConfirmationUI = (args: {
    callId: string;
    shortMessage: string;
    summary: string;
    fullDetails: string;
    disabled: boolean;
    selected?: 'confirm' | 'edit';
  }) => (
    <ConfirmCreateQuizCard
      key={`${message.id}-confirm-${index}`}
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

  const callId = part.toolCallId;
  switch (part.state) {
    case 'input-streaming': {
      return (
        <div
          key={`${callId}-loading`}
          className="text-muted-foreground ml-11 text-sm"
        >
          Loading confirmation request...
        </div>
      );
    }
    case 'input-available': {
      const input = part.input as {
        shortMessage?: string;
        summary?: string;
        fullDetails?: string;
      };
      return renderConfirmationUI({
        callId,
        shortMessage:
          typeof input?.shortMessage === 'string' ? input.shortMessage : '',
        summary: typeof input?.summary === 'string' ? input.summary : '',
        fullDetails:
          typeof input?.fullDetails === 'string' ? input.fullDetails : '',
        disabled: false,
      });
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
      return renderConfirmationUI({
        callId,
        shortMessage:
          typeof input?.shortMessage === 'string' ? input.shortMessage : '',
        summary: typeof input?.summary === 'string' ? input.summary : '',
        fullDetails:
          typeof input?.fullDetails === 'string' ? input.fullDetails : '',
        disabled: true,
        selected,
      });
    }
    case 'output-error': {
      return (
        <div key={`${callId}-error`} className="text-destructive ml-11 text-sm">
          Error: {part.errorText}
        </div>
      );
    }
  }
  return null;
}

export type { AssistantConfirmCreateQuizRenderOptions as ConfirmCreateQuizRenderOptions };
