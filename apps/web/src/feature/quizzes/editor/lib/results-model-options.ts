import { DEFAULT_RESULTS_MODEL, type ResultsModel } from '@aery/types';
import anthropicLogo from '@/assets/anthropic.svg';
import googleLogo from '@/assets/google.svg';
import moonshotLogo from '@/assets/moonshot.svg';
import openaiLogo from '@/assets/openai.svg';
import grokLogo from '@/assets/xai.svg';

export type ResultsModelOption = {
  value: ResultsModel;
  label: string;
  snippet: string;
  logoSrc: string;
};

const MODEL_OPTION_RECORD: Record<ResultsModel, ResultsModelOption> = {
  GROK_4_FAST: {
    value: 'GROK_4_FAST',
    label: 'Grok 4.1 Fast',
    snippet: 'Fastest model great for most tasks',
    logoSrc: grokLogo,
  },
  GPT_5_1: {
    value: 'GPT_5_1',
    label: 'GPT 5.1',
    snippet: 'Best at complex reasoning, slow generation',
    logoSrc: openaiLogo,
  },
  GEMINI_3_PRO: {
    value: 'GEMINI_3_PRO',
    label: 'Gemini 3.0 Pro',
    snippet: "Google's latest advanced model",
    logoSrc: googleLogo,
  },
  KIMI_K2_THINKING: {
    value: 'KIMI_K2_THINKING',
    label: 'Kimi K2 Thinking',
    snippet: 'Balance of reasoning and speed',
    logoSrc: moonshotLogo,
  },
  CLAUDE_SONNET_4_5: {
    value: 'CLAUDE_SONNET_4_5',
    label: 'Claude Sonnet 4.5',
    snippet: 'Balance of reasoning and speed',
    logoSrc: anthropicLogo,
  },
};

export const RESULTS_MODEL_OPTIONS: ResultsModelOption[] = [
  MODEL_OPTION_RECORD.GROK_4_FAST,
  MODEL_OPTION_RECORD.CLAUDE_SONNET_4_5,
  MODEL_OPTION_RECORD.GEMINI_3_PRO,
  MODEL_OPTION_RECORD.KIMI_K2_THINKING,
  MODEL_OPTION_RECORD.GPT_5_1,
];

export function getResultsModelOption(model?: ResultsModel | null): ResultsModelOption {
  const key = model ?? DEFAULT_RESULTS_MODEL;
  return MODEL_OPTION_RECORD[key] ?? MODEL_OPTION_RECORD[DEFAULT_RESULTS_MODEL];
}
