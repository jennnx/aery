import { DEFAULT_RESULTS_MODEL, type ResultsModel } from '@aery/types';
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
    label: 'Grok 4 Fast',
    snippet: 'Fastest model great for most tasks',
    logoSrc: grokLogo,
  },
  GPT_5_1: {
    value: 'GPT_5_1',
    label: 'GPT 5.1',
    snippet: 'Slower but most capable model',
    logoSrc: openaiLogo,
  },
};

export const RESULTS_MODEL_OPTIONS: ResultsModelOption[] = Object.values(MODEL_OPTION_RECORD);

export function getResultsModelOption(model?: ResultsModel | null): ResultsModelOption {
  const key = model ?? DEFAULT_RESULTS_MODEL;
  return MODEL_OPTION_RECORD[key] ?? MODEL_OPTION_RECORD[DEFAULT_RESULTS_MODEL];
}
