import * as React from 'react';
import type { QuizTheme } from '@aery/types';
import '../styles/quiz-typography.css';

export type QuizThemeProviderProps = {
  theme: QuizTheme;
  className?: string;
  children?: React.ReactNode;
};

function computeRadiusPx(radius: QuizTheme['radius']): string {
  if (typeof radius === 'number')
    return `${Math.max(0, Math.min(64, radius))}px`;
  switch (radius) {
    case 'sm':
      return '6px';
    case 'md':
      return '10px';
    case 'lg':
      return '14px';
    default:
      return '10px';
  }
}

function computeFontScale(scale: QuizTheme['fontScale']): number {
  if (typeof scale === 'number') return Math.max(0.8, Math.min(1.3, scale));
  if (scale === 'sm') return 0.95;
  if (scale === 'lg') return 1.1;
  if (scale === 'xl') return 1.2;
  return 1;
}

export function QuizThemeProvider({
  theme,
  className,
  children,
}: QuizThemeProviderProps) {
  const radius = computeRadiusPx(theme.radius);
  const fontScale = computeFontScale(theme.fontScale);
  const s = theme.spaceScale;

  let spaceScale: number;
  if (typeof s === 'number') {
    spaceScale = Math.max(0.8, Math.min(1.2, s));
  } else {
    switch (s) {
      case 'cozy':
        spaceScale = 0.9;
        break;
      case 'comfy':
        spaceScale = 1.0;
        break;
      case 'roomy':
        spaceScale = 1.1;
        break;
      case 'spacious':
        spaceScale = 1.2;
        break;
      default:
        spaceScale = 1.0;
        break;
    }
  }

  const style: React.CSSProperties = {
    // Scoped Tailwind design tokens
    ['--background' as never]: theme.backgroundColor,
    ['--foreground' as never]: theme.textColor,
    ['--muted-foreground' as never]: theme.textColor,
    ['--primary' as never]: theme.primaryColor,
    ['--primary-foreground' as never]:
      theme.primaryForegroundColor ?? '#ffffff',
    ['--card' as never]:
      theme.messageBackgroundColor ??
      'color-mix(in oklab, var(--background), black 3%)',
    ['--card-foreground' as never]: theme.textColor,
    ['--radius' as never]: radius,
    fontFamily: theme.fontFamily,
    fontSize: `calc(1rem * ${fontScale})`,
    ['--quiz-font-scale' as never]: String(fontScale),
    ['--quiz-space-scale' as never]: String(spaceScale),
  } as React.CSSProperties;

  const wrapperClassName = className
    ? `aery-quiz-theme ${className}`
    : 'aery-quiz-theme';

  return (
    <div className={wrapperClassName} style={style}>
      {children}
    </div>
  );
}
