import type { JSONValue } from '@ai-sdk/provider';
import {
  type AssistantModelMessage,
  type ModelMessage,
  type SystemModelMessage,
  type ToolModelMessage,
  type UIMessage,
  type UserModelMessage,
  assistantModelMessageSchema,
  modelMessageSchema,
  systemModelMessageSchema,
  toolModelMessageSchema,
  userModelMessageSchema,
} from 'ai';

import { z } from 'zod';

const aiSdkJsonValue: z.ZodType<JSONValue> = z.lazy(() =>
  z.union([
    z.string(),
    z.number(),
    z.boolean(),
    z.null(),
    z.record(z.string(), aiSdkJsonValue),
    z.array(aiSdkJsonValue),
  ])
);

const messageMetadataSchema = z.object({
  createdAt: z.date(),
  quizChatId: z.cuid2(),
  isSystemMessage: z.boolean().optional(),
  partialMessage: z.boolean().optional(),
});
type MessageMetadata = z.infer<typeof messageMetadataSchema>;

// Helper schema for ProviderMetadata (treated as unknown since not defined in provided code)
const providerMetadataSchema = z.record(
  z.string(),
  z.record(z.string(), aiSdkJsonValue)
);

// Schema for TextUIPart
const textUIPartSchema = z
  .object({
    type: z.literal('text'),
    text: z.string(),
    state: z.enum(['streaming', 'done']).optional(),
    providerMetadata: providerMetadataSchema.optional(),
  })
  .strict();

// Schema for ReasoningUIPart
const reasoningUIPartSchema = z
  .object({
    type: z.literal('reasoning'),
    text: z.string(),
    state: z.enum(['streaming', 'done']).optional(),
    providerMetadata: providerMetadataSchema.optional(),
  })
  .strict();

// Schema for SourceUrlUIPart
const sourceUrlUIPartSchema = z
  .object({
    type: z.literal('source-url'),
    sourceId: z.string(),
    url: z.string(),
    title: z.string().optional(),
    providerMetadata: providerMetadataSchema.optional(),
  })
  .strict();

// Schema for SourceDocumentUIPart
const sourceDocumentUIPartSchema = z
  .object({
    type: z.literal('source-document'),
    sourceId: z.string(),
    mediaType: z.string(),
    title: z.string(),
    filename: z.string().optional(),
    providerMetadata: providerMetadataSchema.optional(),
  })
  .strict();

// Schema for FileUIPart
const fileUIPartSchema = z
  .object({
    type: z.literal('file'),
    mediaType: z.string(),
    filename: z.string().optional(),
    url: z.string(),
    providerMetadata: providerMetadataSchema.optional(),
  })
  .strict();

// Schema for StepStartUIPart
const stepStartUIPartSchema = z
  .object({
    type: z.literal('step-start'),
  })
  .strict();

/** Example tool use
// // Tool Part. Uncomment when we have a tool to use
// const baseToolPartSchema = z.object({
//   toolCallId: z.string(),
//   providerExecuted: z.boolean().optional(),
// })

// // Helper function to construct the different states of a tool part
// const createToolStateSchema = (inputSchema: z.ZodType, outputSchema: z.ZodType, partialInputSchema: z.ZodType) => {
//   z.discriminatedUnion('state', [
//     z.object({
//       state: z.literal('input-streaming'),
//       input: partialInputSchema.optional(), 
//     }).strict(),
//     z.object({
//       state: z.literal('input-available'),
//       input: inputSchema,
//       callProviderMetadata: providerMetadataSchema,
//     }).strict(),
//     z.object({
//       state: z.literal('output-available'),
//       input: inputSchema,
//       output: outputSchema,
//       callProviderMetadata: providerMetadataSchema,
//     }).strict(),
//     z.object({
//       state: z.literal('output-error'),
//       input: inputSchema,
//       errorText: z.string(),
//       callProviderMetadata: providerMetadataSchema,
//     }).strict(),
//   ]);
// };

// // Example tool use
// const weatherInputSchema = ...
// const weatherPartialInputSchema = ...
// const weatherOutputSchema = ...
// const toolWeatherPartSchema = z.object({ type: z.literal('tool-weather')})
//   .and(baseToolPartSchema)
//   .and(createToolStateSchema(weatherInputSchema, weatherOutputSchema, weatherPartialInputSchema))
//   .strict();

// const toolPartSchema = z.discriminatedUnion('type', [
//   toolWeatherPartSchema,
//   // more tools...
// ])
**/

// Union schema for all allowed UIMessagePart variants (excluding tools and data)
const uiMessagePartSchema = z.union([
  textUIPartSchema,
  reasoningUIPartSchema,
  sourceUrlUIPartSchema,
  sourceDocumentUIPartSchema,
  fileUIPartSchema,
  stepStartUIPartSchema,
  // toolPartSchema,
]);

// Top-level UIMessage schema
export const _uiMessageSchema = z.object({
  id: z.cuid2(),
  role: z.enum(['system', 'user', 'assistant']),
  metadata: messageMetadataSchema,
  parts: z.array(uiMessagePartSchema),
}) satisfies z.ZodType<
  // no tools or data parts yet
  UIMessage<MessageMetadata, Record<never, never>, Record<never, never>>
>;

const validatedUiMessageSchema = _uiMessageSchema.strict();
type ValidatedUIMessage = z.infer<typeof validatedUiMessageSchema>;
type ValidatedUIMessagePart = z.infer<typeof uiMessagePartSchema>;

// Serialized version for API responses where Date becomes string
type SerializedValidatedUIMessage = Omit<ValidatedUIMessage, 'metadata'> & {
  metadata: Omit<MessageMetadata, 'createdAt'> & {
    createdAt: string; // ISO string over JSON
  };
};

const persistMessageInputSchema = validatedUiMessageSchema
  .omit({
    metadata: true,
  })
  .extend({
    id: z.cuid2().optional(),
    quizChatId: z.cuid2(),
    isSystemMessage: z.boolean().optional(),
    partialMessage: z.boolean().optional(),
  });
type PersistMessageInput = z.infer<typeof persistMessageInputSchema>;

export {
  systemModelMessageSchema,
  userModelMessageSchema,
  assistantModelMessageSchema,
  toolModelMessageSchema,
  modelMessageSchema,
  validatedUiMessageSchema,
  persistMessageInputSchema,
};
export type {
  MessageMetadata,
  SystemModelMessage,
  UserModelMessage,
  AssistantModelMessage,
  ToolModelMessage,
  ModelMessage,
  ValidatedUIMessage,
  ValidatedUIMessagePart,
  SerializedValidatedUIMessage,
  PersistMessageInput,
};
