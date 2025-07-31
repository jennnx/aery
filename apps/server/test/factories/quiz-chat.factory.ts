// src/test/factories/quiz-chat.factory.ts
import type { ChatMessage, Quiz, QuizChat } from '$/generated/prisma/client';
import type {
  PersistMessageInput,
  ValidatedUIMessage,
} from '$/modules/quiz/message.schemas';
import { faker } from '@faker-js/faker';
import { createId } from '@paralleldrive/cuid2';
import { Factory } from 'fishery';
import type { buildBusinessProfile } from './business-profile.factory';
import type { buildQuizIdea } from './quiz-idea.factory';
import { buildQuizBundle } from './quiz.factory'; // Reuse for base Quiz dependencies
import type { createTestUser } from './user.factory';

/**
 * ChatMessage factory - creates AI SDK v5 compatible messages with parts arrays
 */
const chatMessageFactory = Factory.define<ChatMessage>(({ associations }) => {
  // AI SDK v5 roles
  const role = faker.helpers.arrayElement(['user', 'assistant', 'system']);

  // Create parts array following AI SDK v5 structure
  const parts = [
    {
      type: 'text',
      text: faker.lorem.sentence(),
      providerMetadata: {},
    },
  ];

  // Optional metadata
  const metadata = faker.datatype.boolean(0.3)
    ? { source: 'test', timestamp: new Date().toISOString() }
    : {};

  return {
    id: createId(),
    role,
    parts,
    metadata,
    createdAt: new Date(),
    isSystemMessage: faker.datatype.boolean(0.2), // 20% chance of being a system message
    partialMessage: faker.datatype.boolean(0.1), // 10% chance of being a partial message
    quizChatId: associations.quizChatId || faker.string.alphanumeric(25),
  };
});

/**
 * QuizChat factory
 */
const quizChatFactory = Factory.define<QuizChat>(({ associations }) => ({
  id: createId(),
  quizId: associations.quizId || faker.string.alphanumeric(25),
  isActive: faker.datatype.boolean(),
  createdAt: new Date(),
  updatedAt: new Date(),
}));

/**
 * Build a ChatMessage in-memory with AI SDK v5 structure
 */
export function buildChatMessage(
  overrides?: Partial<ChatMessage>
): ChatMessage {
  return chatMessageFactory.build(overrides);
}

/**
 * Build a UIMessage for testing (AI SDK v5 format)
 */
export function buildUIMessage(
  overrides?: Partial<ValidatedUIMessage>
): ValidatedUIMessage {
  return {
    id: createId(),
    role: 'user',
    parts: [
      {
        type: 'text',
        text: faker.lorem.sentence(),
        providerMetadata: {},
      },
    ],
    metadata: {
      createdAt: new Date(),
      quizChatId: createId(),
      isSystemMessage: false,
      partialMessage: false,
    },
    ...overrides,
  };
}

export function buildPersistMessageInput(
  overrides?: Partial<PersistMessageInput>
): PersistMessageInput {
  return {
    id: createId(),
    quizChatId: createId(),
    role: 'user',
    parts: [
      {
        type: 'text',
        text: faker.lorem.sentence(),
      },
    ],
    isSystemMessage: false,
    partialMessage: false,
    ...overrides,
  };
}

/**
 * Build a QuizChat in-memory
 */
export function buildQuizChat(overrides?: Partial<QuizChat>): QuizChat {
  return quizChatFactory.build(overrides);
}

/**
 * Build a complete quiz chat bundle with dependencies
 * Reuses buildQuizBundle for base (user/businessProfile/quiz), adds chats/messages
 */
export function buildQuizChatBundle(options?: {
  chatCount?: number; // Number of QuizChats
  messagesPerChat?: number; // Messages per chat
  overrides?: {
    quizChat?: Partial<QuizChat>;
    chatMessage?: Partial<ChatMessage>;
    // Pass-through to base bundle
    includeQuizIdea?: boolean;
    user?: Parameters<typeof createTestUser>[0];
    businessProfile?: Parameters<typeof buildBusinessProfile>[0];
    quizIdea?: Parameters<typeof buildQuizIdea>[0];
    quiz?: Partial<Quiz>;
  };
}) {
  const { chatCount = 2, messagesPerChat = 3, overrides = {} } = options || {};

  // Get base quiz bundle
  const baseBundle = buildQuizBundle({
    includeQuizIdea: overrides.includeQuizIdea,
    overrides: {
      user: overrides.user,
      businessProfile: overrides.businessProfile,
      quizIdea: overrides.quizIdea,
      quiz: overrides.quiz,
    },
  });

  // Create QuizChats linked to quiz
  const quizChats = Array.from({ length: chatCount }, (_, index) =>
    buildQuizChat({
      quizId: baseBundle.quiz.id,
      isActive: index === 0, // First active, others inactive by default
      ...overrides.quizChat,
    })
  );

  // Create messages for each chat
  const allMessages: ChatMessage[][] = quizChats.map(quizChat =>
    Array.from({ length: messagesPerChat }, () =>
      buildChatMessage({
        quizChatId: quizChat.id,
        ...overrides.chatMessage,
      })
    )
  );

  return {
    ...baseBundle, // user, businessProfile, (quizIdea), quiz
    quizChats,
    messages: allMessages.flat(), // Flat array of all messages
    messagesByChat: allMessages, // Nested by chat
  };
}
