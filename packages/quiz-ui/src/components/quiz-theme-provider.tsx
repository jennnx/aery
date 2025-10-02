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
  const borderColor = `color-mix(in oklab, ${theme.textColor} 18%, ${theme.backgroundColor} 82%)`;
  const mutedBackground =
    theme.messageBackgroundColor ??
    `color-mix(in oklab, ${theme.backgroundColor} 92%, white 8%)`;

  const style: React.CSSProperties = {
    // Scoped Tailwind design tokens
    ['--background' as never]: theme.backgroundColor,
    ['--foreground' as never]: theme.textColor,
    ['--muted-foreground' as never]: theme.textColor,
    ['--muted' as never]: mutedBackground,
    ['--primary' as never]: theme.primaryColor,
    ['--primary-foreground' as never]:
      theme.primaryForegroundColor ?? '#ffffff',
    ['--secondary' as never]: mutedBackground,
    ['--secondary-foreground' as never]: theme.textColor,
    ['--card' as never]:
      theme.messageBackgroundColor ??
      'color-mix(in oklab, var(--background), black 3%)',
    ['--card-foreground' as never]: theme.textColor,
    ['--border' as never]: borderColor,
    ['--ring' as never]: theme.primaryColor,
    ['--radius' as never]: radius,
    fontFamily: theme.fontFamily,
    fontSize: `calc(1rem * ${fontScale})`,
    ['--quiz-font-scale' as never]: String(fontScale),
    ['--quiz-space-scale' as never]: String(theme.spaceScale[0] || 1),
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
