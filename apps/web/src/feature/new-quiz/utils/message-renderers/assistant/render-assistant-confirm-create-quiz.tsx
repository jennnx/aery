import type { ReactNode } from 'react';
import type { NewQuizIdeaMessage } from '../../../hooks/use-create-new-quiz-idea-chat';
import ConfirmCreateQuizCard from '../../../components/confirm-create-quiz-card';

export type AssistantConfirmCreateQuizRenderOptions = {
  assistantLogoSrc?: string;
  messageContentClassName?: string;
  /** Called when user confirms creation */
  onConfirm: (args: { toolCallId: string; purpose: string }) => void;
  /** Called when user wants to edit details */
  onEdit: (toolCallId: string) => void;
  /** Provide the initial purpose text for a given confirmation card */
  getInitialPurpose?: (args: {
    callId: string;
    summary?: string;
    fullDetails?: string;
  }) => string | undefined;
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
    initialPurpose?: string;
  }) => (
    <ConfirmCreateQuizCard
      key={`${message.id}-confirm-${index}`}
      callId={args.callId}
      shortMessage={args.shortMessage}
      summary={args.summary}
      fullDetails={args.fullDetails}
      disabled={args.disabled}
      selected={args.selected}
      initialPurpose={args.initialPurpose}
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
      const initialPurpose =
        options.getInitialPurpose?.({
          callId,
          summary:
            typeof input?.summary === 'string' ? input.summary : undefined,
          fullDetails:
            typeof input?.fullDetails === 'string'
              ? input.fullDetails
              : undefined,
        }) ?? (typeof input?.summary === 'string' ? input.summary : '');
      return renderConfirmationUI({
        callId,
        shortMessage:
          typeof input?.shortMessage === 'string' ? input.shortMessage : '',
        summary: typeof input?.summary === 'string' ? input.summary : '',
        fullDetails:
          typeof input?.fullDetails === 'string' ? input.fullDetails : '',
        disabled: false,
        initialPurpose,
      });
    }
    case 'output-available': {
      const input = part.input as {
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
      const initialPurpose =
        options.getInitialPurpose?.({
          callId,
          summary:
            typeof input?.summary === 'string' ? input.summary : undefined,
          fullDetails:
            typeof input?.fullDetails === 'string'
              ? input.fullDetails
              : undefined,
        }) ?? (typeof input?.summary === 'string' ? input.summary : '');
      return renderConfirmationUI({
        callId,
        shortMessage:
          typeof input?.shortMessage === 'string' ? input.shortMessage : '',
        summary: typeof input?.summary === 'string' ? input.summary : '',
        fullDetails:
          typeof input?.fullDetails === 'string' ? input.fullDetails : '',
        disabled: true,
        selected,
        initialPurpose,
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
