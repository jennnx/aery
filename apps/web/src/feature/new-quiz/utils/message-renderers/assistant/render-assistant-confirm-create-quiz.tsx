import type { ReactNode } from 'react';
import ConfirmCreateQuizCard from '../../../components/confirm-create-quiz-card';
import type { NewQuizIdeaMessage } from '../../../hooks/use-create-new-quiz-idea-chat';

export type AssistantConfirmCreateQuizRenderOptions = {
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
 * Displays a confirmation card containing the summary and fullDetails with Confirm action.
 * The assistant message should be sent as a separate text part before this tool call.
 */
export function renderAssistantConfirmCreateQuizPart(
  message: NewQuizIdeaMessage,
  part: NewQuizIdeaMessage['parts'][number],
  index: number,
  options: AssistantConfirmCreateQuizRenderOptions
): ReactNode {
  if (message.role !== 'assistant') return null;
  if (part.type !== 'tool-confirmCreateQuiz') return null;

  const renderConfirmationUi = (args: {
    callId: string;
    title: string;
    summary: string;
    fullDetails: string;
    disabled: boolean;
    selected?: 'confirm' | 'edit';
  }) => (
    <ConfirmCreateQuizCard
      key={`${message.id}-confirm-${index}`}
      callId={args.callId}
      title={args.title}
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
    />
  );

  const callId = part.toolCallId;
  switch (part.state) {
    case 'input-streaming': {
      return (
        <div
          key={`${callId}-loading`}
          className="text-muted-foreground ml-12 text-sm font-medium animate-pulse"
        >
          Loading confirmation request...
        </div>
      );
    }
    case 'input-available': {
      const input = part.input as {
        title?: string;
        summary?: string;
        fullDetails?: string;
      };
      return renderConfirmationUi({
        callId,
        title: typeof input?.title === 'string' ? input.title : '',
        summary: typeof input?.summary === 'string' ? input.summary : '',
        fullDetails: typeof input?.fullDetails === 'string' ? input.fullDetails : '',
        disabled: false,
      });
    }
    case 'output-available': {
      const input = part.input as {
        title?: string;
        summary?: string;
        fullDetails?: string;
      };
      const output = part.output as unknown;
      let selected: 'confirm' | 'edit' | undefined;
      if (typeof output === 'string') {
        selected = output === 'confirmed' ? 'confirm' : output === 'edit' ? 'edit' : undefined;
      } else if (output && typeof output === 'object') {
        const status = (output as { status?: string }).status;
        if (status === 'confirmed') selected = 'confirm';
        else if (status === 'edit') selected = 'edit';
      }
      return renderConfirmationUi({
        callId,
        title: typeof input?.title === 'string' ? input.title : '',
        summary: typeof input?.summary === 'string' ? input.summary : '',
        fullDetails: typeof input?.fullDetails === 'string' ? input.fullDetails : '',
        disabled: true,
        selected,
      });
    }
    case 'output-error': {
      return (
        <div key={`${callId}-error`} className="text-destructive ml-12 text-sm font-medium">
          Error: {part.errorText}
        </div>
      );
    }
  }
  return null;
}

export type { AssistantConfirmCreateQuizRenderOptions as ConfirmCreateQuizRenderOptions };
