import type { ReactNode } from 'react';
import ConfirmCreateQuizCard from '../../../components/confirm-create-quiz-card';
import type { NewQuizIdeaMessage } from '../../../hooks/use-create-new-quiz-idea-chat';

export type AssistantConfirmCreateQuizRenderOptions = {
  assistantLogoSrc?: string;
  messageContentClassName?: string;
  /** Called when user confirms creation */
  onConfirm: (args: {
    toolCallId: string;
    title: string;
    purpose: string;
    fullDetails: string;
  }) => void;
};

/**
 * Render assistant confirmation UI for the `confirmCreateQuiz` tool call.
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
  if (part.type !== 'tool-confirmCreateQuiz') return null;

  const renderConfirmationUI = (args: {
    callId: string;
    title: string;
    shortMessage: string;
    summary: string;
    fullDetails: string;
    disabled: boolean;
    selected?: 'confirm' | 'edit';
  }) => (
    <ConfirmCreateQuizCard
      key={`${message.id}-confirm-${index}`}
      callId={args.callId}
      title={args.title}
      shortMessage={args.shortMessage}
      summary={args.summary}
      fullDetails={args.fullDetails}
      disabled={args.disabled}
      selected={args.selected}
      onConfirm={({ toolCallId, purpose }) =>
        options.onConfirm({
          toolCallId,
          title: args.title,
          purpose,
          fullDetails: args.fullDetails,
        })
      }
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
        title?: string;
        shortMessage?: string;
        summary?: string;
        fullDetails?: string;
      };
      return renderConfirmationUI({
        callId,
        title: typeof input?.title === 'string' ? input.title : '',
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
        title?: string;
        shortMessage?: string;
        summary?: string;
        fullDetails?: string;
      };
      const output = part.output as unknown;
      let selected: 'confirm' | 'edit' | undefined = undefined;
      if (typeof output === 'string') {
        selected =
          output === 'confirmed'
            ? 'confirm'
            : output === 'edit'
              ? 'edit'
              : undefined;
      } else if (output && typeof output === 'object') {
        const status = (output as { status?: string }).status;
        if (status === 'confirmed') selected = 'confirm';
        else if (status === 'edit') selected = 'edit';
      }
      return renderConfirmationUI({
        callId,
        title: typeof input?.title === 'string' ? input.title : '',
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

export type {
  AssistantConfirmCreateQuizRenderOptions as ConfirmCreateQuizRenderOptions,
};
