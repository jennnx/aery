import type { QuizTheme } from '@aery/types';
import { ChatThinking } from '@aery/ui/components/chat-thinking';
import { QuizSurface, type QuizSurfaceProps } from './quiz-surface';
import { QuizThemeProvider } from './quiz-theme-provider';

export interface SplashScreenProps {
  theme: QuizTheme;
  surfaceProps?: Omit<QuizSurfaceProps, 'content' | 'children' | 'showAeryWatermark'>;
  surfaceContentClassName?: string;
  displayAeryLogo?: boolean;
}

export function SplashScreen({
  theme,
  surfaceProps,
  surfaceContentClassName,
  displayAeryLogo = false,
}: SplashScreenProps) {
  const {
    contentClassName: contentClassNameProp,
    scrollContent,
    ...surfaceRest
  } = surfaceProps ?? {};
  const contentClassName = [
    'flex min-h-[420px] flex-1 flex-col items-center justify-center p-0',
    contentClassNameProp,
    surfaceContentClassName,
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <div className="flex h-full flex-1 flex-col items-center justify-center gap-6 px-6 py-10 text-center">
      <div className="mx-auto max-w-xl space-y-6">
        <ChatThinking />
        <div className="space-y-2">
          <h2 className="text-foreground text-2xl font-semibold">Analyzing your responses...</h2>
          <p className="text-foreground/70 text-base leading-relaxed">
            We're preparing your personalized results
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <QuizThemeProvider theme={theme} className="h-full w-full">
      <QuizSurface
        {...surfaceRest}
        scrollContent={scrollContent ?? false}
        contentClassName={contentClassName}
        content={content}
        showAeryWatermark={displayAeryLogo}
      />
    </QuizThemeProvider>
  );
}
