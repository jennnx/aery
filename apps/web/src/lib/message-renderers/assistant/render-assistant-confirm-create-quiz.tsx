import type { ReactNode } from 'react';
import type { AeryUIMessage } from '@aery/types/ai';
import { AssistantMessage } from '@aery/quiz-ui/components/message';
import { Card } from '@aery/ui/components/card';
import { Button } from '@aery/ui/components/button';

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
  }) => {
    const { callId, shortMessage, summary, fullDetails, disabled, selected } =
      args;
    return (
      <div key={`${callId}-confirm`}>
        {shortMessage ? (
          <AssistantMessage
            messageContentClassName={options?.messageContentClassName ?? 'mt-1'}
            message={shortMessage}
            assistantLogoSrc={options?.assistantLogoSrc ?? '/aery_logo.webp'}
          />
        ) : null}

        <Card className="mt-2 ml-11 space-y-3 p-4">
          {summary ? (
            <div>
              <div className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                Summary
              </div>
              <div className="mt-1 text-sm whitespace-pre-wrap">{summary}</div>
            </div>
          ) : null}
          {fullDetails ? (
            <div>
              <div className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                Full details
              </div>
              <div className="mt-1 text-sm whitespace-pre-wrap">
                {fullDetails}
              </div>
            </div>
          ) : null}
          <div className="flex gap-2 pt-1">
            <Button
              disabled={disabled}
              variant={selected === 'confirm' ? 'default' : 'secondary'}
              onClick={() => options.onConfirm(callId)}
            >
              {selected === 'confirm' ? 'Confirmed' : 'Confirm'}
            </Button>
            <Button
              disabled={disabled}
              variant={selected === 'edit' ? 'default' : 'secondary'}
              onClick={() => options.onEdit(callId)}
            >
              {selected === 'edit' ? 'Edit selected' : 'Edit'}
            </Button>
          </div>
        </Card>
      </div>
    );
  };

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
