import { Button } from '@aery/ui/components/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@aery/ui/components/card';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@aery/ui/components/collapsible';
import { Label } from '@aery/ui/components/label';
import { Textarea } from '@aery/ui/components/textarea';
import { type FC, useEffect, useState } from 'react';

export type ConfirmCreateQuizCardProps = {
  callId: string;
  title?: string;
  summary?: string;
  fullDetails: string;
  disabled: boolean;
  selected?: 'confirm' | 'edit';
  onConfirm: (args: { toolCallId: string; purpose: string }) => void;
};

export const ConfirmCreateQuizCard: FC<ConfirmCreateQuizCardProps> = ({
  callId,
  title,
  summary,
  fullDetails,
  disabled,
  selected,
  onConfirm,
}) => {
  const [purpose, setPurpose] = useState(summary ?? '');

  useEffect(() => {
    const nextPurpose = summary ?? '';
    setPurpose(nextPurpose);
  }, [summary]);

  const handleConfirm = () => {
    const normalized = purpose.trim();
    onConfirm({
      toolCallId: callId,
      purpose: normalized.length > 0 ? normalized : (summary ?? ''),
    });
  };

  return (
    <div key={`${callId}-confirm`}>
      <Card className="ml-12 border-border/60 shadow-sm transition-all hover:border-border/80">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg font-medium">
            {title && title.trim().length > 0 ? title : 'Confirm quiz creation'}
          </CardTitle>
          <CardDescription className="text-base">
            Review the summary and expand to view full details before proceeding.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {summary ? (
            <div className="space-y-2">
              <div className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Summary
              </div>
              <div className="whitespace-pre-wrap text-base leading-relaxed text-foreground/90">
                {summary}
              </div>
            </div>
          ) : null}

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label
                htmlFor={`${callId}-purpose`}
                className="text-xs font-semibold tracking-wider text-muted-foreground uppercase"
              >
                Purpose
              </Label>
              <span className="text-[11px] text-muted-foreground">
                Internal guide for Aery's AI
              </span>
            </div>
            <Textarea
              id={`${callId}-purpose`}
              value={purpose}
              disabled={disabled}
              onChange={event => setPurpose(event.target.value)}
              placeholder="Describe what this quiz should accomplish."
              className="min-h-[100px] resize-y text-base"
              rows={4}
            />
          </div>

          {fullDetails ? (
            <Collapsible defaultOpen={false}>
              <CollapsibleContent>
                <div className="mt-6 space-y-2">
                  <div className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                    Full details
                  </div>
                  <div className="whitespace-pre-wrap text-base leading-relaxed text-muted-foreground">
                    {fullDetails}
                  </div>
                </div>
              </CollapsibleContent>
              <div className="pt-4">
                <CollapsibleTrigger asChild={true}>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-auto p-0 text-sm font-medium text-muted-foreground hover:text-foreground"
                  >
                    <span className="group-data-[state=open]:hidden">Show details</span>
                    <span className="hidden group-data-[state=open]:inline">Hide details</span>
                  </Button>
                </CollapsibleTrigger>
              </div>
            </Collapsible>
          ) : null}
        </CardContent>
        <CardFooter className="bg-muted/30 px-6 py-4">
          <div className="ml-auto flex gap-3">
            <Button
              disabled={disabled}
              variant="default"
              onClick={handleConfirm}
              className="min-w-[100px] text-base shadow-sm"
              size="lg"
            >
              {selected === 'confirm' ? 'Confirmed' : 'Confirm'}
            </Button>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
};

export default ConfirmCreateQuizCard;
