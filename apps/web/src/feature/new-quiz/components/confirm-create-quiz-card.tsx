import { useEffect, useState, type FC } from 'react';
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
import { Label } from '@aery/ui/components/label';
import { Textarea } from '@aery/ui/components/textarea';

export type ConfirmCreateQuizCardProps = {
  callId: string;
  shortMessage?: string;
  summary?: string;
  fullDetails?: string;
  initialPurpose?: string;
  disabled: boolean;
  selected?: 'confirm' | 'edit';
  onConfirm: (args: { toolCallId: string; purpose: string }) => void;
  onEdit: (toolCallId: string) => void;
  assistantLogoSrc?: string;
  messageContentClassName?: string;
};

export const ConfirmCreateQuizCard: FC<ConfirmCreateQuizCardProps> = ({
  callId,
  shortMessage,
  summary,
  fullDetails,
  initialPurpose,
  disabled,
  selected,
  onConfirm,
  onEdit,
  assistantLogoSrc,
  messageContentClassName,
}) => {
  const [purpose, setPurpose] = useState(initialPurpose ?? summary ?? '');

  useEffect(() => {
    const nextPurpose = initialPurpose ?? summary ?? '';
    setPurpose(nextPurpose);
  }, [initialPurpose, summary]);

  const handleConfirm = () => {
    const normalized = purpose.trim();
    onConfirm({
      toolCallId: callId,
      purpose: normalized.length > 0 ? normalized : (summary ?? ''),
    });
  };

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

          <div className="mt-4 space-y-2">
            <div className="flex items-center justify-between">
              <Label
                htmlFor={`${callId}-purpose`}
                className="text-muted-foreground text-xs font-medium tracking-wide uppercase"
              >
                Purpose
              </Label>
              <span className="text-muted-foreground text-[11px]">
                Internal guide for Aery's AI
              </span>
            </div>
            <Textarea
              id={`${callId}-purpose`}
              value={purpose}
              disabled={disabled}
              onChange={event => setPurpose(event.target.value)}
              placeholder="Describe what this quiz should accomplish."
              className="text-sm"
              rows={4}
            />
          </div>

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
              onClick={handleConfirm}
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
