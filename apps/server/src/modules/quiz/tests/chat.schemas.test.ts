import { createId } from '@paralleldrive/cuid2';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { DeltaContentSchema, GuardResponseSchema } from '../chat.schemas';
import {
  persistMessageInputSchema,
  validatedUiMessageSchema,
} from '../message.schemas';

describe('Chat Schemas', () => {
  it('validates GuardResponse', () => {
    const validAccept = { isAppropriate: true };
    expect(() => GuardResponseSchema.parse(validAccept)).not.toThrow();

    const validReject = { isAppropriate: false, reason: 'Offensive' };
    expect(() => GuardResponseSchema.parse(validReject)).not.toThrow();

    const invalid = { isAppropriate: 'yes' };
    expect(() => GuardResponseSchema.parse(invalid)).toThrow(z.ZodError);
  });

  it('validates PersistMessageInput', () => {
    const validInput = {
      quizChatId: createId(),
      role: 'user',
      parts: [
        {
          type: 'text',
          text: 'Test message',
        },
      ],
    };
    expect(() => persistMessageInputSchema.parse(validInput)).not.toThrow();

    const validAssistant = {
      quizChatId: createId(),
      role: 'assistant' as const,
      parts: [
        {
          type: 'text' as const,
          text: 'Response message',
          providerMetadata: {},
        },
      ],
    };
    expect(() => persistMessageInputSchema.parse(validAssistant)).not.toThrow();

    const invalidRole = { ...validInput, role: 'invalid' };
    expect(() => persistMessageInputSchema.parse(invalidRole)).toThrow(
      z.ZodError
    );
  });

  it('validates ValidatedUIMessage', () => {
    const validMessage = {
      id: createId(),
      role: 'user',
      parts: [
        {
          type: 'text',
          text: 'Hello world',
          providerMetadata: {},
        },
      ],
      metadata: { createdAt: new Date(), quizChatId: createId() },
    };
    expect(() => validatedUiMessageSchema.parse(validMessage)).not.toThrow();

    const invalidRole = { ...validMessage, role: 'invalid' };
    expect(() => validatedUiMessageSchema.parse(invalidRole)).toThrow(
      z.ZodError
    );
  });

  it('validates DeltaContent', () => {
    const valid = { changes: { targetAudience: 'New audience' } };
    expect(() => DeltaContentSchema.parse(valid)).not.toThrow();

    const invalid = { changes: { unknown: 'field' } };
    expect(() => DeltaContentSchema.parse(invalid)).toThrow(z.ZodError);
  });
});
