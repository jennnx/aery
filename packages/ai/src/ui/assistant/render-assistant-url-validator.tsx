import type { ReactNode } from 'react';
import type { UIMessage, UITools, UIMessagePart } from 'ai';
import { AssistantMessage } from '@aery/quiz-ui/components/message';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@aery/ui/components/card';
import { Button } from '@aery/ui/components/button';
import { Input } from '@aery/ui/components/input';
import { CheckCircle2, XCircle } from 'lucide-react';
import { useState, useCallback } from 'react';
import { isUrlValidatorPart } from '../../tools/profile/url-validator';

export type AssistantUrlValidatorRenderOptions = {
  assistantLogoSrc?: string;
  messageContentClassName?: string;
  onUrlCheck?: (args: {
    toolCallId: string;
    url: string;
  }) => Promise<boolean> | boolean;
  onNoUrl?: (toolCallId: string) => void;
};

export function renderAssistantUrlValidatorToolPart<TOOLS extends UITools>(
  message: UIMessage<unknown, never, TOOLS>,
  part: UIMessagePart<never, TOOLS>,
  index: number,
  options?: AssistantUrlValidatorRenderOptions
): ReactNode {
  const uv = isUrlValidatorPart(part);
  if (!uv) return null;
  const callId = (part as { toolCallId?: string }).toolCallId ?? `${index}`;
  const state = (part as { state?: string }).state;
  const disabled = state !== 'input-available';

  return (
    <AssistantMessage
      key={`${message.id}-url-${index}`}
      message={
        <UrlValidatorCard
          key={`${message.id}-url-${index}`}
          callId={callId}
          disabled={disabled}
          onCheck={url =>
            options?.onUrlCheck?.({ toolCallId: callId, url }) ?? false
          }
          onNoUrl={() => options?.onNoUrl?.(callId)}
          assistantLogoSrc={options?.assistantLogoSrc}
          messageContentClassName={options?.messageContentClassName}
        />
      }
    />
  );
}

function UrlValidatorCard(props: {
  callId: string;
  disabled?: boolean;
  assistantLogoSrc?: string;
  messageContentClassName?: string;
  onCheck: (url: string) => Promise<boolean> | boolean;
  onNoUrl: () => void;
}) {
  const [value, setValue] = useState('');
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<'success' | 'error' | null>(null);
  const handleCheck = useCallback(async () => {
    if (props.disabled) return;
    try {
      setChecking(true);
      const ok = await props.onCheck(value);
      setResult(ok ? 'success' : 'error');
    } finally {
      setChecking(false);
    }
  }, [props, value]);

  return (
    <div key={`${props.callId}-url-validator`}>
      <Card className="border-muted-foreground/20">
        <CardHeader>
          <CardTitle>Business website URL</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2">
            <Input
              value={value}
              onChange={e => setValue(e.target.value)}
              placeholder={'tryaery.com'}
              disabled={props.disabled}
            />
            <Button onClick={handleCheck} disabled={props.disabled || checking}>
              Validate URL
            </Button>
            {result === 'success' ? (
              <CheckCircle2 className="text-green-600" size={20} />
            ) : result === 'error' ? (
              <XCircle className="text-red-600" size={20} />
            ) : null}
          </div>
        </CardContent>
        <CardFooter>
          <div className="text-muted-foreground ml-auto text-xs">
            <button
              type="button"
              onClick={props.onNoUrl}
              className="hover:text-foreground underline underline-offset-4"
              disabled={props.disabled}
            >
              I don't have a business url
            </button>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}
