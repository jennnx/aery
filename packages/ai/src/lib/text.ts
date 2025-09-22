import { generateText } from 'ai';
import type { LanguageModel } from 'ai';
import type { AIGenerateTextOptions, ProviderOptionsLike } from './types';
import { buildToolSet } from './util';

type Params = {
  model: LanguageModel;
  prompt: string;
  options?: Partial<AIGenerateTextOptions>;
};

export async function text({
  model,
  prompt,
  options,
}: Params): Promise<string> {
  const result = await generateText({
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
  return result.text;
}
