import { streamText } from 'ai';
import type { LanguageModel } from 'ai';
import type { AIStreamTextOptions, ProviderOptionsLike } from './types';
import { buildToolSet } from './util';

type Params = {
  model: LanguageModel;
  prompt: string;
  options?: Partial<AIStreamTextOptions>;
};

export function stream({ model, prompt, options }: Params) {
  return streamText({
    model,
    prompt,
    system: options?.system,
    tools: buildToolSet(options?.tools),
    toolChoice: options?.toolChoice,
    stopWhen: options?.stopWhen,
    temperature: options?.temperature,
    maxOutputTokens: options?.maxOutputTokens,
    providerOptions: options?.providerOptions as
      | ProviderOptionsLike
      | undefined,
  });
}
