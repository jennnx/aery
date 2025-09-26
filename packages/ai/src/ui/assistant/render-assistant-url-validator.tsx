import type { ReactNode, KeyboardEvent } from 'react';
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
import { useState, useCallback, useRef, useEffect } from 'react';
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
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!props.disabled && inputRef.current) {
      inputRef.current.focus();
    }
  }, [props.disabled]);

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

  // Add onEnterSubmit: submit on Enter key
  const handleInputKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
      if (
        e.key === 'Enter' &&
        !props.disabled &&
        !checking &&
        value.trim().length > 0
      ) {
        e.preventDefault();
        handleCheck();
      }
    },
    [props.disabled, checking, value, handleCheck]
  );

  const isSubmitDisabled =
    props.disabled || checking || value.trim().length === 0;

  return (
    <div key={`${props.callId}-url-validator`}>
      <Card className="border-muted-foreground/20">
        <CardHeader>
          <CardTitle className="font-semibold">Business website URL</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2">
            <Input
              ref={inputRef}
              value={value}
              onChange={e => setValue(e.target.value)}
              placeholder={props.disabled ? '' : 'tryaery.com'}
              disabled={props.disabled}
              onKeyDown={handleInputKeyDown}
            />
            {result === 'success' ? (
              <CheckCircle2 className="text-green-600" size={20} />
            ) : (
              <Button onClick={handleCheck} disabled={isSubmitDisabled}>
                Validate URL
              </Button>
            )}
            {result === 'error' ? (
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
