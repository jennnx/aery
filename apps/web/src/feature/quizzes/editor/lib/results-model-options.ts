import { DEFAULT_RESULTS_MODEL, type ResultsModel } from '@aery/types';
import anthropicLogo from '@/assets/anthropic.svg';
import googleLogo from '@/assets/google.svg';
import openaiLogo from '@/assets/openai.svg';
import grokLogo from '@/assets/xai.svg';

export type ResultsModelOption = {
  value: ResultsModel;
  label: string;
  snippet: string;
  logoSrc: string;
};

const MODEL_OPTION_RECORD: Record<ResultsModel, ResultsModelOption> = {
  GROK_4_1_FAST: {
    value: 'GROK_4_1_FAST',
    label: 'Grok 4.1 Fast',
    snippet: "XAI's fast reasoning model",
    logoSrc: grokLogo,
  },
  GPT_5_2: {
    value: 'GPT_5_2',
    label: 'GPT 5.2',
    snippet: "OpenAI's state of the art model",
    logoSrc: openaiLogo,
  },
  GEMINI_3_PRO: {
    value: 'GEMINI_3_PRO',
    label: 'Gemini 3.0 Pro',
    snippet: "Google's frontier model",
    logoSrc: googleLogo,
  },
  GEMINI_3_FLASH: {
    value: 'GEMINI_3_FLASH',
    label: 'Gemini 3.0 Flash',
    snippet: "Google's fast model for simple tasks",
    logoSrc: googleLogo,
  },
  CLAUDE_SONNET_4_5: {
    value: 'CLAUDE_SONNET_4_5',
    label: 'Claude Sonnet 4.5',
    snippet: "Anthropic's latest Sonnet reasoning model",
    logoSrc: anthropicLogo,
  },
};

export const RESULTS_MODEL_OPTIONS: ResultsModelOption[] = [
  MODEL_OPTION_RECORD.GROK_4_1_FAST,
  MODEL_OPTION_RECORD.CLAUDE_SONNET_4_5,
  MODEL_OPTION_RECORD.GEMINI_3_PRO,
  MODEL_OPTION_RECORD.GEMINI_3_FLASH,
  MODEL_OPTION_RECORD.GPT_5_2,
];

export function getResultsModelOption(model?: ResultsModel | null): ResultsModelOption {
  const key = model ?? DEFAULT_RESULTS_MODEL;
  return MODEL_OPTION_RECORD[key] ?? MODEL_OPTION_RECORD[DEFAULT_RESULTS_MODEL];
}
