import type { FC } from 'react';
import { AssistantMessage } from '@aery/quiz-ui/components/message';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@aery/ui/components/card';
import { Button } from '@aery/ui/components/button';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@aery/ui/components/collapsible';

export type ConfirmCreateQuizCardProps = {
  callId: string;
  shortMessage?: string;
  summary?: string;
  fullDetails?: string;
  disabled: boolean;
  selected?: 'confirm' | 'edit';
  onConfirm: (toolCallId: string) => void;
  onEdit: (toolCallId: string) => void;
  assistantLogoSrc?: string;
  messageContentClassName?: string;
};

export const ConfirmCreateQuizCard: FC<ConfirmCreateQuizCardProps> = ({
  callId,
  shortMessage,
  summary,
  fullDetails,
  disabled,
  selected,
  onConfirm,
  onEdit,
  assistantLogoSrc,
  messageContentClassName,
}) => {
  return (
    <div key={`${callId}-confirm`}>
      {shortMessage ? (
        <AssistantMessage
          messageContentClassName={messageContentClassName ?? 'mt-1'}
          message={shortMessage}
          assistantLogoSrc={assistantLogoSrc ?? '/aery_logo.webp'}
        />
      ) : null}

      <Card className="mt-2 ml-11">
        <CardHeader>
          <CardTitle>Confirm quiz creation</CardTitle>
          <CardDescription>
            Review the summary and expand to view full details before
            proceeding.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {summary ? (
            <div className="space-y-1">
              <div className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                Summary
              </div>
              <div className="text-sm whitespace-pre-wrap">{summary}</div>
            </div>
          ) : null}

          {fullDetails ? (
            <Collapsible defaultOpen={false}>
              <CollapsibleContent>
                <div className="mt-4 space-y-1">
                  <div className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                    Full details
                  </div>
                  <div className="text-sm whitespace-pre-wrap">
                    {fullDetails}
                  </div>
                </div>
              </CollapsibleContent>
              <div className="pt-2">
                <CollapsibleTrigger asChild>
                  <Button
                    variant="link"
                    size="sm"
                    className="group text-primary h-auto p-0 text-xs underline-offset-4 hover:underline"
                  >
                    <span className="group-data-[state=open]:hidden">
                      Show details
                    </span>
                    <span className="hidden group-data-[state=open]:inline">
                      Hide details
                    </span>
                  </Button>
                </CollapsibleTrigger>
              </div>
            </Collapsible>
          ) : null}
        </CardContent>
        <CardFooter>
          <div className="ml-auto flex gap-2">
            <Button
              disabled={disabled}
              variant="default"
              onClick={() => onConfirm(callId)}
            >
              {selected === 'confirm' ? 'Confirmed' : 'Confirm'}
            </Button>
            <Button
              disabled={disabled}
              variant="outline"
              onClick={() => onEdit(callId)}
            >
              {selected === 'edit' ? 'Edit selected' : 'Edit'}
            </Button>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
};

export default ConfirmCreateQuizCard;
