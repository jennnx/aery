import type { QuizTheme, WelcomeScreenConfig } from '@aery/types';
import { motion } from 'motion/react';
import * as React from 'react';
import { QuizThemeProvider } from './quiz-theme-provider';
import type { WelcomeScreenLayoutProps } from './welcome-screen-layout.types';
import { WelcomeScreenLayoutSimple } from './welcome-screen-layout-simple';
import { WelcomeScreenLayoutSplitColor } from './welcome-screen-layout-split-color';
import { WelcomeScreenLayoutSplitImage } from './welcome-screen-layout-split-image';
import { containerVariants, imageVariants, itemVariants } from './welcome-screen-variants';

export interface WelcomeScreenProps {
  config: WelcomeScreenConfig;
  theme: QuizTheme;
  logoUrl?: string;
  businessLogoUrl?: string;
  businessLogoPlacement?: 'top-left' | 'top-right';
  imageUrl?: string | null;
  onStart?: () => void;
  preview?: boolean;
  displayAeryLogo?: boolean;
  embedded?: boolean;
}

type WelcomeScreenLayoutKey = 'simple' | 'split-image' | 'split-color';

const LAYOUT_COMPONENTS: Record<
  WelcomeScreenLayoutKey,
  React.ComponentType<WelcomeScreenLayoutProps>
> = {
  simple: WelcomeScreenLayoutSimple,
  'split-image': WelcomeScreenLayoutSplitImage,
  'split-color': WelcomeScreenLayoutSplitColor,
};

export function WelcomeScreen({
  config,
  theme,
  logoUrl,
  businessLogoUrl,
  businessLogoPlacement,
  imageUrl,
  onStart,
  preview = false,
  displayAeryLogo = false,
  embedded = false,
}: WelcomeScreenProps) {
  const interactive = Boolean(onStart) && !preview;
  const handleClick = React.useCallback(() => {
    if (interactive && onStart) {
      onStart();
    }
  }, [interactive, onStart]);

  const hasImage = Boolean(imageUrl);
  const layoutKey: WelcomeScreenLayoutKey = (config.layout ??
    (hasImage ? 'split-image' : 'simple')) as WelcomeScreenLayoutKey;
  const LayoutComponent = LAYOUT_COMPONENTS[layoutKey] ?? LAYOUT_COMPONENTS.simple;

  return (
    <QuizThemeProvider theme={theme} className="h-full w-full">
      <div
        className={
          embedded
            ? 'relative flex h-full min-h-0 w-full flex-col overflow-hidden bg-background text-foreground'
            : 'relative flex h-full min-h-screen w-full flex-col overflow-y-auto overflow-x-hidden bg-background text-foreground'
        }
      >
        {/* Background Elements (Global) */}
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
          <div
            className="absolute inset-0 opacity-[0.15] hidden sm:block"
            style={{
              backgroundImage: `radial-gradient(${theme.textColor} 1px, transparent 1px)`,
              backgroundSize: '32px 32px',
              maskImage: 'linear-gradient(to bottom, black 40%, transparent 100%)',
              WebkitMaskImage: 'linear-gradient(to bottom, black 40%, transparent 100%)',
            }}
          />
          <motion.div
            className="absolute -top-[20%] -left-[10%] h-[70%] w-[70%] rounded-full bg-primary/5 blur-[100px]"
            animate={{ scale: [1, 1.1, 1], opacity: [0.5, 0.3, 0.5], rotate: [0, 10, 0] }}
            transition={{ duration: 15, repeat: Infinity, ease: 'linear' }}
          />
          <motion.div
            className="absolute top-[20%] -right-[10%] h-[60%] w-[60%] rounded-full bg-primary/5 blur-[100px]"
            animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.5, 0.3], x: [0, -50, 0] }}
            transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
          />
        </div>

        <LayoutComponent
          config={config}
          logoUrl={logoUrl}
          businessLogoUrl={businessLogoUrl}
          businessLogoPlacement={businessLogoPlacement}
          imageUrl={imageUrl}
          interactive={interactive}
          handleClick={interactive ? handleClick : undefined}
          displayAeryLogo={displayAeryLogo}
          containerVariants={containerVariants}
          itemVariants={itemVariants}
          imageVariants={imageVariants}
        />
      </div>
    </QuizThemeProvider>
  );
}
