import { http, HttpResponse } from 'msw'
import { client } from '@/modules/core/lib/client'
import type { InferResponseType } from 'hono/client'

// Infer the response type from the Hono client
type QuizGenerationsResponse = InferResponseType<
  (typeof client.api)['quiz-idea']['generations']['$get']
>

type QuizListResponse = InferResponseType<(typeof client.api)['quiz']['$get']>

export const handlers = [
  // GET /api/quiz - List all quizzes
  http.get('*/api/quiz', () => {
    const response: QuizListResponse = {
      ok: true,
      data: [
        {
          id: 'quiz-1',
          title: 'Test Quiz Title',
          slug: 'test-quiz-title-abc123',
          status: 'DRAFT',
          questions: [],
          resultType: 'STATIC',
          deliveryMethod: 'EMAIL_GATE',
          captureFields: ['EMAIL'],
          captureRequired: ['EMAIL'],
          captureWhen: 'BEFORE_RESULTS',
          campaignObjective: 'Generate qualified leads for our B2B SaaS platform',
          quizObjective: 'Identify potential customers ready for our solution',
          targetAudience: 'B2B SaaS companies looking to improve their sales process',
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
          businessProfileId: 'test-profile-123',
          userId: 'test-user-123',
          quizIdeaId: 'idea-1',
        },
        {
          id: 'quiz-2',
          title: 'Another Test Quiz',
          slug: 'another-test-quiz-xyz789',
          status: 'PUBLISHED',
          questions: [
            {
              id: 'q1',
              text: 'What is your favorite color?',
              type: 'multiple_choice',
              options: ['Red', 'Blue', 'Green'],
            },
          ],
          resultType: 'DYNAMIC',
          deliveryMethod: 'IMMEDIATE',
          captureFields: ['EMAIL', 'NAME'],
          captureRequired: ['EMAIL'],
          captureWhen: 'AFTER_RESULTS',
          campaignObjective: 'Increase brand awareness and engagement',
          quizObjective: 'Create an interactive experience to boost engagement',
          targetAudience: 'General consumers interested in personalized recommendations',
          createdAt: '2024-01-02T00:00:00Z',
          updatedAt: '2024-01-02T00:00:00Z',
          businessProfileId: 'test-profile-123',
          userId: 'test-user-123',
          quizIdeaId: 'idea-2',
        },
      ],
    }

    return HttpResponse.json(response)
  }),

  http.get('*/api/quiz-idea/generations', () => {
    const response: QuizGenerationsResponse = {
      ok: true,
      data: [
        {
          id: 'gen-1',
          campaignGoal: 'Generate qualified leads for our B2B SaaS platform',
          generatedAt: '2024-01-15T10:30:00Z',
          businessProfileId: 'test-profile-123',
          userId: 'test-user-123',
          quizIdeas: [
            {
              id: 'idea-1',
              title: 'Is Your Business Ready for AI Automation?',
              shortDescription:
                'Help prospects evaluate their AI readiness and identify implementation gaps',
              whatIsThis:
                "An assessment tool that evaluates a company's current processes and identifies opportunities for AI implementation",
              whyThisQuiz:
                'Positions you as an AI thought leader while qualifying leads based on their readiness to adopt your solution',
              archetype: 'DIAGNOSTIC_ASSESSMENT',
              subtype: 'READINESS_ASSESSMENT',
              quizType: 'STATIC',
              recommendedScore: 0.95,
              isArchived: false,
              createdAt: '2024-01-15T10:30:00Z',
              updatedAt: '2024-01-15T10:30:00Z',
              businessProfileId: 'test-profile-123',
              userId: 'test-user-123',
              generationId: 'gen-1',
            },
            {
              id: 'idea-2',
              title: 'Find Your Perfect SaaS Security Solution',
              shortDescription:
                'Match businesses with the right security tools based on their specific needs',
              whatIsThis:
                'A personalized recommendation engine that analyzes security requirements and suggests appropriate solutions',
              whyThisQuiz:
                'Demonstrates expertise while gathering detailed requirement data from potential customers',
              archetype: 'RECOMMENDATION_SOLUTION',
              subtype: 'PRODUCT_RECOMMENDER',
              quizType: 'DYNAMIC',
              recommendedScore: 0.89,
              isArchived: false,
              createdAt: '2024-01-15T10:31:00Z',
              updatedAt: '2024-01-15T10:31:00Z',
              businessProfileId: 'test-profile-123',
              userId: 'test-user-123',
              generationId: 'gen-1',
            },
          ],
        },
        {
          id: 'gen-2',
          campaignGoal: 'Identify enterprise customers ready for digital transformation',
          generatedAt: '2024-01-14T14:15:00Z',
          businessProfileId: 'test-profile-123',
          userId: 'test-user-123',
          quizIdeas: [
            {
              id: 'idea-3',
              title: 'Digital Transformation Maturity Assessment',
              shortDescription:
                "Evaluate your organization's digital readiness across key dimensions",
              whatIsThis:
                'A comprehensive assessment that benchmarks digital capabilities against industry standards',
              whyThisQuiz:
                'Identifies high-value prospects who need transformation services while providing valuable insights',
              archetype: 'DIAGNOSTIC_ASSESSMENT',
              subtype: 'BUSINESS_PERFORMANCE_AUDIT',
              quizType: 'STATIC',
              recommendedScore: 0.92,
              isArchived: false,
              createdAt: '2024-01-14T14:15:00Z',
              updatedAt: '2024-01-14T14:15:00Z',
              businessProfileId: 'test-profile-123',
              userId: 'test-user-123',
              generationId: 'gen-2',
            },
          ],
        },
      ],
    }

    return HttpResponse.json(response)
  }),

  // GET /api/quiz/:id/chat - Get chat messages for a quiz
  http.get('*/api/quiz/:id/chat', () => {
    const response = {
      ok: true,
      data: {
        chat: {
          id: 'chat-1',
          quizId: 'quiz-1',
          isActive: true,
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
        },
        messages: [
          {
            id: 'msg-1',
            role: 'assistant',
            metadata: {
              createdAt: '2024-01-01T00:00:00Z',
              quizChatId: 'chat-1',
            },
            parts: [
              {
                type: 'text',
                text: "Welcome! I'm here to help you create an engaging quiz. What would you like to create a quiz about?",
                state: 'done',
              },
            ],
          },
          {
            id: 'msg-2',
            role: 'user',
            metadata: {
              createdAt: '2024-01-01T00:05:00Z',
              quizChatId: 'chat-1',
            },
            parts: [
              {
                type: 'text',
                text: 'I want to create a quiz about digital marketing skills.',
                state: 'done',
              },
            ],
          },
          {
            id: 'msg-3',
            role: 'assistant',
            metadata: {
              createdAt: '2024-01-01T00:05:30Z',
              quizChatId: 'chat-1',
            },
            parts: [
              {
                type: 'text',
                text: "That's a great topic! I'll help you create a digital marketing skills quiz. Let me start by understanding your audience and goals.",
                state: 'done',
              },
            ],
          },
        ],
      },
    }

    return HttpResponse.json(response)
  }),

  // Handle malformed requests when quiz ID is not provided (testing fallback)
  http.get('*/api/quiz/chat', () => {
    const response = {
      ok: true,
      data: {
        chat: {
          id: 'chat-fallback',
          quizId: 'fallback-quiz',
          isActive: true,
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
        },
        messages: [
          {
            id: 'msg-fallback',
            role: 'assistant',
            metadata: {
              createdAt: '2024-01-01T00:00:00Z',
              quizChatId: 'chat-fallback',
            },
            parts: [
              {
                type: 'text',
                text: 'Fallback response for missing quiz ID',
                state: 'done',
              },
            ],
          },
        ],
      },
    }

    return HttpResponse.json(response)
  }),
]
