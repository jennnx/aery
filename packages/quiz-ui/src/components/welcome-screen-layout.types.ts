import type { WelcomeScreenConfig } from '@aery/types';
import type { Variants } from 'motion/react';

export interface WelcomeScreenLayoutProps {
  config: WelcomeScreenConfig;
  logoUrl?: string;
  businessLogoUrl?: string;
  businessLogoPlacement?: 'top-left' | 'top-right';
  imageUrl?: string | null;
  interactive: boolean;
  handleClick?: () => void;
  displayAeryLogo?: boolean;
  containerVariants: Variants;
  itemVariants: Variants;
  imageVariants: Variants;
}
