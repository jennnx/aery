import { AssistantMessage } from '@aery/quiz-ui/components/message';
import { Button } from '@aery/ui/components/button';
import { Loader } from '@aery/ui/components/loader';
import type { InferUITool, UIMessage, UIMessagePart, UITools } from 'ai';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { isStartResearchPart, type startResearchTool } from '../../tools/profile/start-research';

type JobId = string;

export type AssistantStartResearchRenderOptions = {
  assistantLogoSrc?: string;
  messageContentClassName?: string;
  onStartResearch?: (
    toolCall: InferUITool<typeof startResearchTool>['input']
  ) => Promise<JobId | null>;
  onGoToNewProfile?: () => void;
  getJobStatus?: (
    jobId: JobId
  ) => 'pending' | 'inProgress' | 'success' | 'failed' | 'canceled' | undefined;
  addToolResult?: (args: {
    tool: 'startResearchTool';
    toolCallId: string;
    output: {
      success: boolean;
      jobId: string | null;
      error?: string;
    };
  }) => void;
};

type StartResearchButtonProps = {
  input: InferUITool<typeof startResearchTool>['input'];
  onStartResearch: AssistantStartResearchRenderOptions['onStartResearch'];
  onResearchStarted: (jobId: JobId) => void;
  onError: (error: string) => void;
};

function StartResearchButton({
  input,
  onStartResearch,
  onResearchStarted,
  onError,
}: StartResearchButtonProps) {
  const handleClick = async () => {
    try {
      const jobId = await onStartResearch?.(input);
      if (jobId) {
        onResearchStarted(jobId);
      } else {
        onError('Failed to start research — job already running');
      }
    } catch (error) {
      console.error('Error starting research:', error);
      onError(error instanceof Error ? error.message : 'Unknown error');
    }
  };

  return (
    <div className="mt-2 ml-11 flex items-center gap-3">
      <Button onClick={handleClick}>Start Research</Button>
    </div>
  );
}

type ResearchStartedLoadingProps = {
  businessName: string;
};

function ResearchStartedLoading({ businessName }: ResearchStartedLoadingProps) {
  return (
    <div className="mt-2 ml-11">
      <div className="border-border/60 bg-muted/60 rounded-lg border p-3">
        <div className="flex items-start gap-3">
          <Loader variant="loading-dots" text="Researching" />
          <div className="space-y-1">
            <p className="text-sm font-medium">Researching information on {businessName}...</p>
          </div>
        </div>
      </div>
    </div>
  );
}

type AssistantStartResearchToolPartProps<TOOLS extends UITools> = {
  message: UIMessage<unknown, never, TOOLS>;
  part: UIMessagePart<never, TOOLS>;
  index: number;
  options?: AssistantStartResearchRenderOptions;
};

function AssistantStartResearchToolPart<TOOLS extends UITools>({
  message,
  part,
  index,
  options,
}: AssistantStartResearchToolPartProps<TOOLS>) {
  // All hooks must be called before any early returns
  const [jobId, setJobId] = useState<JobId | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Use ref to avoid infinite loop from unstable options object
  const addToolResultRef = useRef(options?.addToolResult);
  useEffect(() => {
    addToolResultRef.current = options?.addToolResult;
  }, [options?.addToolResult]);

  const sr = isStartResearchPart(part);
  const jobStatus = jobId && sr ? options?.getJobStatus?.(jobId) : undefined;
  const toolCallId = sr ? part.toolCallId : null;

  // When job completes, call addToolResult
  useEffect(() => {
    if (!sr || !toolCallId) return;
    if (!(jobId && jobStatus)) return;

    if (jobStatus === 'success') {
      addToolResultRef.current?.({
        tool: 'startResearchTool',
        toolCallId,
        output: {
          success: true,
          jobId,
        },
      });
    } else if (jobStatus === 'failed' || jobStatus === 'canceled') {
      addToolResultRef.current?.({
        tool: 'startResearchTool',
        toolCallId,
        output: {
          success: false,
          jobId,
          error: jobStatus === 'failed' ? 'Research job failed' : 'Research job was canceled',
        },
      });
    }
  }, [sr, jobId, jobStatus, toolCallId]);

  // Early return check after all hooks have been called
  if (!sr) return null;
  const { state, input } = part;

  if (state === 'input-streaming') {
    return (
      <AssistantMessage
        key={`${message.id}-sr-loading-${index}`}
        messageContentClassName={options?.messageContentClassName ?? 'mt-1'}
        message={<Loader variant="text-shimmer" text="Thinking" />}
        assistantLogoSrc={options?.assistantLogoSrc ?? '/aery_logo.webp'}
      />
    );
  }

  if (state === 'input-available') {
    // Show error state if research failed to start
    if (error) {
      return (
        <div key={`${message.id}-sr-${index}`}>
          <AssistantMessage
            messageContentClassName={options?.messageContentClassName ?? 'mt-1'}
            message={input.messageToUser}
            assistantLogoSrc={options?.assistantLogoSrc ?? '/aery_logo.webp'}
          />
          <div className="mt-2 ml-11">
            <div className="border-destructive/50 bg-destructive/10 text-destructive rounded-lg border p-3">
              <p className="text-sm font-medium">Research failed to start</p>
              <p className="text-muted-foreground mt-1 text-sm">{error}</p>
            </div>
          </div>
        </div>
      );
    }

    // Show success state with button to navigate
    if (jobStatus === 'success') {
      return (
        <div key={`${message.id}-sr-${index}`}>
          <AssistantMessage
            messageContentClassName={options?.messageContentClassName ?? 'mt-1'}
            message={input.messageToUser}
            assistantLogoSrc={options?.assistantLogoSrc ?? '/aery_logo.webp'}
          />
          <div className="mt-2 ml-11">
            <Button variant="default" onClick={() => options?.onGoToNewProfile?.()}>
              Go to new profile
            </Button>
          </div>
        </div>
      );
    }

    // Show loading state while research is ongoing
    if (jobId && (jobStatus === 'pending' || jobStatus === 'inProgress')) {
      return (
        <div key={`${message.id}-sr-${index}`}>
          <AssistantMessage
            messageContentClassName={options?.messageContentClassName ?? 'mt-1'}
            message={input.messageToUser}
            assistantLogoSrc={options?.assistantLogoSrc ?? '/aery_logo.webp'}
          />
          <ResearchStartedLoading businessName={input.businessName} />
        </div>
      );
    }

    // Show failed/canceled state
    if (jobStatus === 'failed' || jobStatus === 'canceled') {
      return (
        <div key={`${message.id}-sr-${index}`}>
          <AssistantMessage
            messageContentClassName={options?.messageContentClassName ?? 'mt-1'}
            message={input.messageToUser}
            assistantLogoSrc={options?.assistantLogoSrc ?? '/aery_logo.webp'}
          />
          <div className="mt-2 ml-11">
            <div className="border-destructive/50 bg-destructive/10 text-destructive rounded-lg border p-3">
              <p className="text-sm font-medium">Research failed</p>
              <p className="text-muted-foreground mt-1 text-sm">
                {jobStatus === 'failed'
                  ? 'The research job encountered an error'
                  : 'The research job was canceled'}
              </p>
            </div>
          </div>
        </div>
      );
    }

    // Initial state: show button to start research
    return (
      <div key={`${message.id}-sr-${index}`}>
        <AssistantMessage
          messageContentClassName={options?.messageContentClassName ?? 'mt-1'}
          message={input.messageToUser}
          assistantLogoSrc={options?.assistantLogoSrc ?? '/aery_logo.webp'}
        />
        <StartResearchButton
          input={input}
          onStartResearch={options?.onStartResearch}
          onResearchStarted={setJobId}
          onError={setError}
        />
      </div>
    );
  }

  if (state === 'output-available') {
    // This state should not be reached since we handle everything in input-available
    // But we'll keep it for safety
    return null;
  }

  if (state === 'output-error') {
    return (
      <div key={`${message.id}-sr-error-${index}`} className="mt-2 ml-11">
        <div className="border-destructive/50 bg-destructive/10 text-destructive rounded-lg border p-3">
          <p className="text-sm font-medium">Error occurred</p>
          <p className="text-muted-foreground mt-1 text-sm">{part.errorText}</p>
        </div>
      </div>
    );
  }

  return null;
}

export function renderAssistantStartResearchToolPart<TOOLS extends UITools>(
  message: UIMessage<unknown, never, TOOLS>,
  part: UIMessagePart<never, TOOLS>,
  index: number,
  options?: AssistantStartResearchRenderOptions
): ReactNode {
  return (
    <AssistantStartResearchToolPart
      key={`${message.id}-sr-${index}`}
      message={message}
      part={part}
      index={index}
      options={options}
    />
  );
}
