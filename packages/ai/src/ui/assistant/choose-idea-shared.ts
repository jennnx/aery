import type { LucideIcon } from 'lucide-react';
import { Trophy, Sparkles, Lightbulb } from 'lucide-react';

export type ChooseIdeaItem = {
  ideaName: string;
  ideaOneLiner: string;
  ideaFullDescription: string;
  ideaSupportingStat: { text: string; source: string };
  ideaSlot: 'best' | 'runner_up' | 'creative';
};

export const slotAccentText: Record<ChooseIdeaItem['ideaSlot'], string> = {
  best: 'text-emerald-600 dark:text-emerald-400',
  runner_up: 'text-blue-600 dark:text-blue-400',
  creative: 'text-purple-600 dark:text-purple-400',
};

export const slotHoverBorder: Record<ChooseIdeaItem['ideaSlot'], string> = {
  best: 'hover:border-emerald-300/60 dark:hover:border-emerald-800/50',
  runner_up: 'hover:border-blue-300/60 dark:hover:border-blue-800/50',
  creative: 'hover:border-purple-300/60 dark:hover:border-purple-800/50',
};

export const slotLabels: Record<ChooseIdeaItem['ideaSlot'], string> = {
  best: 'Best Choice',
  runner_up: 'Runner Up',
  creative: 'Creative Pick',
};

export const slotIcons: Record<ChooseIdeaItem['ideaSlot'], LucideIcon> = {
  best: Trophy,
  runner_up: Sparkles,
  creative: Lightbulb,
};

export const slotHoverBg: Record<ChooseIdeaItem['ideaSlot'], string> = {
  best: 'hover:bg-emerald-50 dark:hover:bg-emerald-900/30',
  runner_up: 'hover:bg-blue-50 dark:hover:bg-blue-900/30',
  creative: 'hover:bg-purple-50 dark:hover:bg-purple-900/30',
};

export const slotButtonBorder: Record<ChooseIdeaItem['ideaSlot'], string> = {
  best: 'border-emerald-300 dark:border-emerald-700',
  runner_up: 'border-blue-300 dark:border-blue-700',
  creative: 'border-purple-300 dark:border-purple-700',
};

export const slotButtonHoverBorder: Record<ChooseIdeaItem['ideaSlot'], string> =
  {
    best: 'hover:border-emerald-400 dark:hover:border-emerald-500',
    runner_up: 'hover:border-blue-400 dark:hover:border-blue-500',
    creative: 'hover:border-purple-400 dark:hover:border-purple-500',
  };
