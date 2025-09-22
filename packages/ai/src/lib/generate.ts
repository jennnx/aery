import { generateText } from 'ai';
import type { LanguageModel, ModelMessage } from 'ai';
import type { AIGenerateOptions, ProviderOptionsLike } from './types';
import { buildToolSet } from './util';

type Params = {
  model: LanguageModel;
  options: AIGenerateOptions;
};

export function generate({ model, options }: Params) {
  const promptOrMessages =
    options.messages !== undefined
      ? { messages: options.messages as Array<ModelMessage> }
      : { prompt: options.prompt ?? '' };

  return generateText({
    model,
    ...promptOrMessages,
    system: options.system,
    tools: buildToolSet(options.tools),
    toolChoice: options.toolChoice,
    stopWhen: options.stopWhen,
    temperature: options.temperature,
    maxOutputTokens: options.maxOutputTokens,
    providerOptions: options.providerOptions as ProviderOptionsLike,
  });
}
