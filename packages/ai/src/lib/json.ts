import { generateObject } from 'ai';
import type { LanguageModel } from 'ai';
import type { z } from 'zod';
import type { AIGenerateObjectOptions, ProviderOptionsLike } from './types';
import { buildToolSet } from './util';

type Params<TSchema extends z.ZodSchema<unknown>> = {
  model: LanguageModel;
  prompt: string;
  schema: TSchema;
  options?: Partial<AIGenerateObjectOptions>;
};

export async function json<TSchema extends z.ZodSchema<unknown>>({
  model,
  prompt,
  schema,
  options,
}: Params<TSchema>): Promise<z.infer<TSchema>> {
  const { object } = await generateObject({
    model,
    prompt,
    schema,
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
  return object as z.infer<TSchema>;
}
