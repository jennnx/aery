// src/test/factories/quiz-chat.factory.ts
import type { ChatMessage, Quiz, QuizChat } from '$/generated/prisma/client';
import { faker } from '@faker-js/faker';
import { Factory } from 'fishery';
import type { buildBusinessProfile } from './business-profile.factory';
import type { buildQuizIdea } from './quiz-idea.factory';
import { buildQuizBundle } from './quiz.factory'; // Reuse for base Quiz dependencies
import type { createTestUser } from './user.factory';

/**
 * ChatMessage factory
 */
const chatMessageFactory = Factory.define<ChatMessage>(({ associations }) => {
  // Realistic SDK-like roles
  const role = faker.helpers.arrayElement([
    'user',
    'assistant',
    'system',
    'tool',
  ]);

  // Realistic content: 70% chance simple string, 30% array of Parts (e.g., text + tool_call)
  const content = faker.datatype.boolean(0.7)
    ? faker.lorem.sentence() // Simple string
    : [
        // Array of Parts
        { type: 'text', text: faker.lorem.sentence() },
        faker.datatype.boolean()
          ? {
              type: 'tool_call',
              id: faker.string.alphanumeric(8),
              function: { name: 'example_tool', arguments: '{}' },
            }
          : {},
      ].filter(Boolean); // Filter undefined for optional tool

  // Optional metadata: 50% chance, with SDK-like extras (e.g., error or tool_results)
  const metadata = faker.datatype.boolean(0.5)
    ? faker.helpers.arrayElement([
        { error: 'Timeout' },
        { tool_results: [{ id: faker.string.alphanumeric(8), result: '{}' }] },
        null, // Or empty
      ])
    : {};

  return {
    id: faker.string.alphanumeric(25), // Mock CUID
    role,
    content,
    metadata,
    createdAt: new Date(),
    quizChatId: associations.quizChatId || faker.string.alphanumeric(25),
  };
});

/**
 * QuizChat factory
 */
const quizChatFactory = Factory.define<QuizChat>(({ associations }) => ({
  id: faker.string.alphanumeric(25), // Mock CUID
  quizId: associations.quizId || faker.string.alphanumeric(25),
  isActive: faker.datatype.boolean(),
  createdAt: new Date(),
  updatedAt: new Date(),
}));

/**
 * Build a ChatMessage in-memory
 */
export function buildChatMessage(
  overrides?: Partial<ChatMessage>
): ChatMessage {
  return chatMessageFactory.build(overrides);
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
