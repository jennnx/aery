import * as React from 'react';
import type { QuizTheme } from '@aery/types';
import { QuizThemeProvider } from './quiz-theme-provider';
import { QuizSurface, type QuizSurfaceProps } from './quiz-surface';
import {
  QuestionComposer,
  type QuestionComposerProps,
} from './question-composer';
import { AssistantMessage, UserMessage } from './message';

export type QuizChatMessage = {
  id: string;
  role: 'assistant' | 'user';
  content: React.ReactNode;
  assistantLogoSrc?: string;
  messageClassName?: string;
  messageContentClassName?: string;
};

export interface QuizRendererProps {
  theme: QuizTheme;
  logoUrl?: string;
  history?: ReadonlyArray<QuizChatMessage>;
  composer?: Omit<QuestionComposerProps, 'logoUrl'>;
  footerSlot?: React.ReactNode;
  surfaceProps?: Omit<QuizSurfaceProps, 'content' | 'children'>;
  surfaceContentClassName?: string;
}

export function QuizRenderer({
  theme,
  logoUrl,
  history,
  composer,
  footerSlot,
  surfaceProps,
  surfaceContentClassName,
}: QuizRendererProps) {
  const surfaceContent = React.useMemo(() => {
    return (
      <div className="flex h-full min-h-0 flex-col">
        {history?.length && history.length > 0 ? (
          <div className="flex min-h-0 flex-1 flex-col gap-6">
            {history?.map(message => {
              if (message.role === 'assistant') {
                return (
                  <AssistantMessage
                    key={message.id}
                    message={message.content}
                    assistantLogoSrc={
                      message.assistantLogoSrc !== undefined
                        ? message.assistantLogoSrc
                        : logoUrl
                    }
                    messageClassName={message.messageClassName}
                    messageContentClassName={message.messageContentClassName}
                  />
                );
              }
              return (
                <UserMessage
                  key={message.id}
                  message={message.content}
                  messageClassName={message.messageClassName}
                  messageContentClassName={message.messageContentClassName}
                />
              );
            })}
          </div>
        ) : null}
        {composer ? (
          <div className="h-full">
            <QuestionComposer {...composer} logoUrl={logoUrl} />
          </div>
        ) : null}
      </div>
    );
  }, [composer, history, logoUrl]);

  return (
    <QuizThemeProvider theme={theme}>
      <QuizSurface
        {...surfaceProps}
        contentClassName={surfaceContentClassName}
        content={surfaceContent}
      >
        {footerSlot}
      </QuizSurface>
    </QuizThemeProvider>
  );
}
