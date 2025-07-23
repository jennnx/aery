import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  DeltaContentSchema,
  GuardResponseSchema,
  PersistMessageInputSchema,
} from '../chat.schemas';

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
    const validString = {
      quizChatId: 'clh3sa0fl0000qzrm5qwqe4mq',
      role: 'user',
      content: 'Test',
    };
    expect(() => PersistMessageInputSchema.parse(validString)).not.toThrow();

    const validArray = {
      quizChatId: 'clh3sa0fl0000qzrm5qwqe4mq',
      role: 'assistant',
      content: [{ type: 'text', text: 'Response' }],
      metadata: { partial: true },
    };
    expect(() => PersistMessageInputSchema.parse(validArray)).not.toThrow();

    const invalidRole = { ...validString, role: 'invalid' };
    expect(() => PersistMessageInputSchema.parse(invalidRole)).toThrow(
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
