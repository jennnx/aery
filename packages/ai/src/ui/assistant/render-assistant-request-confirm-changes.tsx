import { AssistantMessage } from '@aery/quiz-ui/components/message';
import {
  Confirmation,
  ConfirmationAccepted,
  ConfirmationAction,
  ConfirmationActions,
  ConfirmationRejected,
  ConfirmationRequest,
  ConfirmationTitle,
} from '@aery/ui/components/ai-elements/confirmation';
import { Loader } from '@aery/ui/components/loader';
import type { UIMessage, UIMessagePart, UITools } from 'ai';
import type { ReactNode } from 'react';
import { isRequestConfirmChangesFromUserPart } from '../../tools/quizzes/request-confirm-changes';

export type AssistantRequestConfirmChangesRenderOptions = {
  assistantLogoSrc?: string;
  messageContentClassName?: string;
  // biome-ignore lint/suspicious/noExplicitAny: Unfortunately, we can't import the Id type into the ai package. The key type is an Id<'quizDraftSuggestions'>, which is enforced everywhere else.
  onConfirmChanges?: (args: { toolCallId: string; key: any }) => Promise<void>;
  onRejectChanges?: (args: { toolCallId: string }) => void;
  disabled?: boolean;
};

/**
 * Renders a preview of the changes list for request-confirm-changes,
 * used in both 'input-available' and 'output-available' states.
 */
function ChangesPreview({
  toolCallId,
  changes,
}: {
  toolCallId: string | undefined;
  changes: string[];
}) {
  if (!Array.isArray(changes) || changes.length === 0) return null;
  return (
    <>
      <ConfirmationTitle>Review these changes to your quiz:</ConfirmationTitle>
      <ul className="mt-2 ml-4 list-disc space-y-1 text-sm">
        {changes.map((change: string, idx: number) => (
          <li key={`${toolCallId ?? 'tc'}-${idx}-${change.slice(0, 20)}`}>{change}</li>
        ))}
      </ul>
    </>
  );
}

/**
 * Render assistant confirmation UI for the `requestConfirmChangesFromUser` tool call.
 * Shows a confirmation card with the list of changes and approve/reject actions.
 */
export function renderAssistantRequestConfirmChangesPart<TOOLS extends UITools>(
  message: UIMessage<unknown, never, TOOLS>,
  part: UIMessagePart<never, TOOLS>,
  index: number,
  options?: AssistantRequestConfirmChangesRenderOptions
): ReactNode {
  const toolPart = isRequestConfirmChangesFromUserPart(part);
  if (!toolPart) return null;

  const { state, input, output } = part;
  const logo = options?.assistantLogoSrc ?? '/aery_logo.webp';
  const contentClass = options?.messageContentClassName ?? 'mt-1';

  if (state === 'input-streaming') {
    return (
      <AssistantMessage
        key={`${message.id}-confirm-changes-loading-${index}`}
        assistantLogoSrc={logo}
        messageContentClassName={contentClass}
        message={<Loader variant="text-shimmer" text="Preparing changes" />}
      />
    );
  }

  if (state === 'input-available') {
    if (!input) return null;

    return (
      <AssistantMessage
        key={`${message.id}-confirm-changes-${index}`}
        assistantLogoSrc={logo}
        messageContentClassName={contentClass}
        message={
          <Confirmation state={state} className="w-full max-w-md">
            <ConfirmationRequest>
              <ChangesPreview toolCallId={part.toolCallId} changes={input.changes} />
            </ConfirmationRequest>
            <ConfirmationActions>
              <ConfirmationAction
                onClick={() => {
                  if (part.toolCallId && input.key) {
                    options?.onConfirmChanges?.({
                      toolCallId: part.toolCallId,
                      key: input.key,
                    });
                  }
                }}
                disabled={options?.disabled === true}
              >
                Approve
              </ConfirmationAction>
              <ConfirmationAction
                variant="outline"
                onClick={() => {
                  if (part.toolCallId) {
                    options?.onRejectChanges?.({
                      toolCallId: part.toolCallId,
                    });
                  }
                }}
                disabled={options?.disabled === true}
              >
                Reject
              </ConfirmationAction>
            </ConfirmationActions>
          </Confirmation>
        }
      />
    );
  }

  if (state === 'output-available') {
    // Always show the changes as preview just like for input-available.
    // When in output-available, input may possibly be undefined, so be defensive.
    const changesToShow = input?.changes ?? [];
    return (
      <AssistantMessage
        key={`${message.id}-confirm-changes-output-${index}`}
        assistantLogoSrc={logo}
        messageContentClassName={contentClass}
        message={
          <Confirmation state={state} approval={output} className="w-full max-w-md">
            <ConfirmationRequest>
              <ChangesPreview toolCallId={part.toolCallId} changes={changesToShow} />
            </ConfirmationRequest>
            <ConfirmationAccepted>
              <ConfirmationTitle>Changes approved.</ConfirmationTitle>
              <ChangesPreview toolCallId={part.toolCallId} changes={changesToShow} />
            </ConfirmationAccepted>
            <ConfirmationRejected>
              <ConfirmationTitle>
                Changes rejected. No updates were made to your quiz.
              </ConfirmationTitle>
            </ConfirmationRejected>
          </Confirmation>
        }
      />
    );
  }

  if (state === 'output-error') {
    return (
      <div
        key={`${message.id}-confirm-changes-error-${index}`}
        className="text-destructive mt-2 ml-11 text-sm"
      >
        {part.errorText ?? 'Something went wrong while requesting confirmation.'}
      </div>
    );
  }

  return null;
}
