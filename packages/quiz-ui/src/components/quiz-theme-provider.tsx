import type { QuizTheme } from '@aery/types';
import * as React from 'react';
import '../styles/mobile-optimization.css';
import '../styles/quiz-typography.css';
import { findFontByStack } from '../lib/supported-fonts';

export type QuizThemeProviderProps = {
  theme: QuizTheme;
  className?: string;
  children?: React.ReactNode;
};

function computeRadiusPx(radius: QuizTheme['radius']): string {
  if (typeof radius === 'number') return `${Math.max(0, Math.min(64, radius))}px`;
  switch (radius) {
    case 'sm':
      return '3px';
    case 'md':
      return '14px';
    case 'lg':
      return '20px';
    default:
      return '14px';
  }
}

function computeFontScale(scale: QuizTheme['fontScale']): number {
  if (typeof scale === 'number') return Math.max(0.8, Math.min(1.3, scale));
  if (scale === 'sm') return 0.95;
  if (scale === 'lg') return 1.1;
  if (scale === 'xl') return 1.2;
  return 1;
}

export function QuizThemeProvider({ theme, className, children }: QuizThemeProviderProps) {
  // Best-effort runtime font loader for supported Google Fonts
  React.useEffect(() => {
    const font = findFontByStack(theme.fontFamily);
    if (!font?.googleHref) return;
    const id = `aery-font-${font.key}`;
    if (document.getElementById(id)) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = font.googleHref;
    link.id = id;
    document.head.appendChild(link);
    return () => {
      // Keep the font link for subsequent navigations; do not remove on unmount
    };
  }, [theme.fontFamily]);
  const radius = computeRadiusPx(theme.radius);
  const fontScale = computeFontScale(theme.fontScale);
  const spaceScale =
    typeof theme.spaceScale[0] === 'number'
      ? Math.max(0.7, Math.min(1.5, theme.spaceScale[0]))
      : 0.9;
  const radiusValue = Number.parseFloat(radius) || 10;
  const clampRadius = (value: number) => `${Math.max(0, value)}px`;
  const createSpacing = (px: number) => `calc(${px}px * ${spaceScale})`;
  const borderColor = `color-mix(in oklab, ${theme.textColor} 14%, ${theme.backgroundColor} 86%)`;
  const mutedBackground = `color-mix(in oklab, ${theme.backgroundColor} 94%, white 6%)`;

  const style: React.CSSProperties = {
    // Scoped Tailwind design tokens
    ['--background' as never]: theme.backgroundColor,
    ['--foreground' as never]: theme.textColor,
    ['--muted-foreground' as never]: `color-mix(in oklab, ${theme.textColor} 70%, ${theme.backgroundColor} 30%)`,
    ['--muted' as never]: mutedBackground,
    ['--primary' as never]: theme.primaryColor,
    ['--primary-foreground' as never]: theme.primaryForegroundColor ?? '#ffffff',
    ['--secondary' as never]: mutedBackground,
    ['--secondary-foreground' as never]: theme.textColor,
    ['--card' as never]: 'color-mix(in oklab, var(--background), black 2%)',
    ['--card-foreground' as never]: theme.textColor,
    ['--border' as never]: borderColor,
    ['--ring' as never]: theme.primaryColor,
    ['--radius' as never]: radius,
    fontFamily: theme.fontFamily,
    fontSize: `calc(1rem * ${fontScale})`,
    ['--quiz-font-scale' as never]: String(fontScale),
    ['--quiz-space-scale' as never]: String(spaceScale),
    ['--radius-sm' as never]: clampRadius(radiusValue - 4),
    ['--radius-md' as never]: clampRadius(radiusValue - 2),
    ['--radius-lg' as never]: clampRadius(radiusValue),
    ['--radius-xl' as never]: clampRadius(radiusValue + 4),
    ['--quiz-space-0' as never]: '0px',
    ['--quiz-space-1' as never]: createSpacing(4),
    ['--quiz-space-1-5' as never]: createSpacing(6),
    ['--quiz-space-2' as never]: createSpacing(8),
    ['--quiz-space-2-5' as never]: createSpacing(10),
    ['--quiz-space-3' as never]: createSpacing(12),
    ['--quiz-space-3-5' as never]: createSpacing(14),
    ['--quiz-space-4' as never]: createSpacing(16),
    ['--quiz-space-5' as never]: createSpacing(20),
    ['--quiz-space-6' as never]: createSpacing(24),
    ['--quiz-space-8' as never]: createSpacing(32),
    ['--quiz-space-10' as never]: createSpacing(40),
    ['--quiz-space-12' as never]: createSpacing(48),
    ['--quiz-space-16' as never]: createSpacing(64),
    ['--quiz-space-20' as never]: createSpacing(80),
    // Chat-specific subtle tokens (neutrals-forward)
    ['--chat-accent' as never]: theme.primaryColor,
    ['--chat-accent-foreground' as never]: theme.primaryForegroundColor ?? '#ffffff',
    ['--chat-surface' as never]: 'color-mix(in oklab, var(--background), black 4%)',
    ['--chat-surface-strong' as never]: 'color-mix(in oklab, var(--background), black 6%)',
    ['--chat-ring' as never]: borderColor,
    ['--chat-timestamp' as never]: `color-mix(in oklab, ${theme.textColor} 50%, ${theme.backgroundColor} 50%)`,
    ['--chat-radius' as never]: radius,
    ['--chat-radius-message' as never]: `max(calc(${radius} - 2px), 6px)`,
    ['--chat-radius-surface' as never]: `max(calc(${radius} + 8px), 12px)`,
    // 4pt spacing system helpers
    ['--space-1' as never]: '4px',
    ['--space-2' as never]: '8px',
    ['--space-3' as never]: '12px',
    ['--space-4' as never]: '16px',
    ['--space-5' as never]: '20px',
    ['--space-6' as never]: '24px',
  } as React.CSSProperties;

  const wrapperClassName = className ? `aery-quiz-theme ${className}` : 'aery-quiz-theme';

  return (
    <div className={wrapperClassName} style={style}>
      {children}
    </div>
  );
}
