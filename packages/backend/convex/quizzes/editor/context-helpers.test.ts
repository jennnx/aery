/**
 * Tests for context helper functions
 *
 * These helpers build context pieces for AI workbench injection
 */

import { describe, expect, it, vi } from 'vitest';
import type { Doc, Id } from '../../_generated/dataModel';
import type { QueryCtx } from '../../_generated/server';
import {
  buildScopedContextPiece,
  buildUniversalPieces,
  packageSystemPrompt,
} from './context-helpers';
import type { EditorContextPayload } from './types';

// Mock context type
type MockQueryCtx = Partial<QueryCtx>;

describe('buildUniversalPieces', () => {
  it('returns array with 3 pieces (business summary, quiz purpose, questions outline)', async () => {
    // Arrange: Create mock quiz and context
    const mockQuiz: Doc<'quizzes'> = {
      _id: 'quiz123' as Id<'quizzes'>,
      _creationTime: Date.now(),
      title: 'Product Fit Quiz',
      purpose: 'Help users find the right product',
      businessProfileId: 'profile123' as Id<'businessProfiles'>,
      userId: 'user123',
      slug: 'product-fit',
      activeReleaseId: null,
      creationJobId: null,
    };

    const mockBusinessProfile: Doc<'businessProfiles'> = {
      _id: 'profile123' as Id<'businessProfiles'>,
      _creationTime: Date.now(),
      userId: 'user123',
      name: 'Acme Corp',
      summary: 'We sell enterprise SaaS products',
      research: 'Detailed research about the company',
      isDeleted: false,
    };

    const mockDraft: Doc<'quizDrafts'> = {
      _id: 'draft123' as Id<'quizDrafts'>,
      _creationTime: Date.now(),
      quizId: 'quiz123' as Id<'quizzes'>,
      updatedAt: Date.now(),
      updatedBy: 'user123',
      payload: {
        Q: [
          { id: 'q1', type: 'single', prompt: 'What is your role?' },
          { id: 'q2', type: 'multi', prompt: 'What features do you need?' },
          { id: 'q3', type: 'text', prompt: 'Tell us about your team' },
        ],
      },
    };

    const mockCtx = {
      db: {
        get: vi.fn().mockImplementation((id: Id<'businessProfiles'>) => {
          if (id === 'profile123') return Promise.resolve(mockBusinessProfile);
          return Promise.resolve(null);
        }),
        query: vi.fn().mockReturnValue({
          withIndex: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnThis(),
            unique: vi.fn().mockResolvedValue(mockDraft),
          }),
        }),
      },
    } as unknown as MockQueryCtx;

    // Act
    const pieces = await buildUniversalPieces(mockCtx as QueryCtx, mockQuiz);

    // Assert
    expect(pieces).toHaveLength(3);
    expect(pieces.map(p => p.label)).toEqual([
      'business_summary',
      'quiz_purpose',
      'questions_outline',
    ]);
  });

  it('each piece has label and content properties', async () => {
    // Arrange
    const mockQuiz: Doc<'quizzes'> = {
      _id: 'quiz123' as Id<'quizzes'>,
      _creationTime: Date.now(),
      title: 'Test Quiz',
      purpose: 'Test purpose',
      businessProfileId: 'profile123' as Id<'businessProfiles'>,
      userId: 'user123',
      slug: 'test',
      activeReleaseId: null,
      creationJobId: null,
    };

    const mockBusinessProfile: Doc<'businessProfiles'> = {
      _id: 'profile123' as Id<'businessProfiles'>,
      _creationTime: Date.now(),
      userId: 'user123',
      name: 'Test Co',
      summary: 'Test summary',
      isDeleted: false,
    };

    const mockDraft: Doc<'quizDrafts'> = {
      _id: 'draft123' as Id<'quizDrafts'>,
      _creationTime: Date.now(),
      quizId: 'quiz123' as Id<'quizzes'>,
      updatedAt: Date.now(),
      updatedBy: 'user123',
      payload: {
        Q: [{ id: 'q1', type: 'single', prompt: 'Question 1' }],
      },
    };

    const mockCtx = {
      db: {
        get: vi.fn().mockResolvedValue(mockBusinessProfile),
        query: vi.fn().mockReturnValue({
          withIndex: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnThis(),
            unique: vi.fn().mockResolvedValue(mockDraft),
          }),
        }),
      },
    } as unknown as MockQueryCtx;

    // Act
    const pieces = await buildUniversalPieces(mockCtx as QueryCtx, mockQuiz);

    // Assert
    for (const piece of pieces) {
      expect(piece).toHaveProperty('label');
      expect(piece).toHaveProperty('content');
      expect(typeof piece.label).toBe('string');
      expect(typeof piece.content).toBe('string');
      expect(piece.label.length).toBeGreaterThan(0);
      expect(piece.content.length).toBeGreaterThan(0);
    }
  });

  it('questions outline includes all question IDs and titles', async () => {
    // Arrange
    const mockQuiz: Doc<'quizzes'> = {
      _id: 'quiz123' as Id<'quizzes'>,
      _creationTime: Date.now(),
      title: 'Test Quiz',
      purpose: 'Test purpose',
      businessProfileId: 'profile123' as Id<'businessProfiles'>,
      userId: 'user123',
      slug: 'test',
      activeReleaseId: null,
      creationJobId: null,
    };

    const mockBusinessProfile: Doc<'businessProfiles'> = {
      _id: 'profile123' as Id<'businessProfiles'>,
      _creationTime: Date.now(),
      userId: 'user123',
      name: 'Test Co',
      summary: 'Test summary',
      isDeleted: false,
    };

    const mockDraft: Doc<'quizDrafts'> = {
      _id: 'draft123' as Id<'quizDrafts'>,
      _creationTime: Date.now(),
      quizId: 'quiz123' as Id<'quizzes'>,
      updatedAt: Date.now(),
      updatedBy: 'user123',
      payload: {
        Q: [
          { id: 'q1', type: 'single', prompt: 'First question' },
          { id: 'q2', type: 'multi', prompt: 'Second question' },
          { id: 'q3', type: 'text', prompt: 'Third question' },
        ],
      },
    };

    const mockCtx = {
      db: {
        get: vi.fn().mockResolvedValue(mockBusinessProfile),
        query: vi.fn().mockReturnValue({
          withIndex: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnThis(),
            unique: vi.fn().mockResolvedValue(mockDraft),
          }),
        }),
      },
    } as unknown as MockQueryCtx;

    // Act
    const pieces = await buildUniversalPieces(mockCtx as QueryCtx, mockQuiz);
    const outlinePiece = pieces.find(p => p.label === 'questions_outline');

    // Assert
    expect(outlinePiece).toBeDefined();
    expect(outlinePiece?.content).toContain('q1');
    expect(outlinePiece?.content).toContain('q2');
    expect(outlinePiece?.content).toContain('q3');
    expect(outlinePiece?.content).toContain('First question');
    expect(outlinePiece?.content).toContain('Second question');
    expect(outlinePiece?.content).toContain('Third question');
  });

  it('output is deterministic (same input → same output)', async () => {
    // Arrange
    const mockQuiz: Doc<'quizzes'> = {
      _id: 'quiz123' as Id<'quizzes'>,
      _creationTime: Date.now(),
      title: 'Deterministic Quiz',
      purpose: 'Testing determinism',
      businessProfileId: 'profile123' as Id<'businessProfiles'>,
      userId: 'user123',
      slug: 'deterministic',
      activeReleaseId: null,
      creationJobId: null,
    };

    const mockBusinessProfile: Doc<'businessProfiles'> = {
      _id: 'profile123' as Id<'businessProfiles'>,
      _creationTime: Date.now(),
      userId: 'user123',
      name: 'Deterministic Co',
      summary: 'Same every time',
      isDeleted: false,
    };

    const mockDraft: Doc<'quizDrafts'> = {
      _id: 'draft123' as Id<'quizDrafts'>,
      _creationTime: Date.now(),
      quizId: 'quiz123' as Id<'quizzes'>,
      updatedAt: Date.now(),
      updatedBy: 'user123',
      payload: {
        Q: [{ id: 'q1', type: 'single', prompt: 'Question 1' }],
      },
    };

    const mockCtx = {
      db: {
        get: vi.fn().mockResolvedValue(mockBusinessProfile),
        query: vi.fn().mockReturnValue({
          withIndex: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnThis(),
            unique: vi.fn().mockResolvedValue(mockDraft),
          }),
        }),
      },
    } as unknown as MockQueryCtx;

    // Act
    const pieces1 = await buildUniversalPieces(mockCtx as QueryCtx, mockQuiz);
    const pieces2 = await buildUniversalPieces(mockCtx as QueryCtx, mockQuiz);

    // Assert
    expect(pieces1).toHaveLength(pieces2.length);
    for (let i = 0; i < pieces1.length; i++) {
      expect(pieces1[i]?.label).toBe(pieces2[i]?.label);
      expect(pieces1[i]?.content).toBe(pieces2[i]?.content);
    }
  });
});

describe('buildScopedContextPiece', () => {
  it('returns single object with label and content', async () => {
    // Arrange
    const mockQuiz: Doc<'quizzes'> = {
      _id: 'quiz123' as Id<'quizzes'>,
      _creationTime: Date.now(),
      title: 'Test Quiz',
      purpose: 'Test purpose',
      businessProfileId: 'profile123' as Id<'businessProfiles'>,
      userId: 'user123',
      slug: 'test',
      activeReleaseId: null,
      creationJobId: null,
    };

    const mockDraft: Doc<'quizDrafts'> = {
      _id: 'draft123' as Id<'quizDrafts'>,
      _creationTime: Date.now(),
      quizId: 'quiz123' as Id<'quizzes'>,
      updatedAt: Date.now(),
      updatedBy: 'user123',
      payload: {
        Q: [
          {
            id: 'q1',
            type: 'single',
            prompt: 'What is your role?',
            required: true,
            options: [
              { id: 'opt1', label: 'Developer' },
              { id: 'opt2', label: 'Designer' },
            ],
          },
        ],
      },
    };

    const mockCtx = {
      db: {
        query: vi.fn().mockReturnValue({
          withIndex: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnThis(),
            unique: vi.fn().mockResolvedValue(mockDraft),
          }),
        }),
      },
    } as unknown as MockQueryCtx;

    const context: EditorContextPayload = { scope: 'question', questionId: 'q1' };

    // Act
    const piece = await buildScopedContextPiece(mockCtx as QueryCtx, mockQuiz, context);

    // Assert
    expect(piece).toHaveProperty('label');
    expect(piece).toHaveProperty('content');
    expect(typeof piece.label).toBe('string');
    expect(typeof piece.content).toBe('string');
  });

  it('for scope=question, includes full question details (prompt, type, options, validation)', async () => {
    // Arrange
    const mockQuiz: Doc<'quizzes'> = {
      _id: 'quiz123' as Id<'quizzes'>,
      _creationTime: Date.now(),
      title: 'Test Quiz',
      purpose: 'Test purpose',
      businessProfileId: 'profile123' as Id<'businessProfiles'>,
      userId: 'user123',
      slug: 'test',
      activeReleaseId: null,
      creationJobId: null,
    };

    const mockDraft: Doc<'quizDrafts'> = {
      _id: 'draft123' as Id<'quizDrafts'>,
      _creationTime: Date.now(),
      quizId: 'quiz123' as Id<'quizzes'>,
      updatedAt: Date.now(),
      updatedBy: 'user123',
      payload: {
        Q: [
          {
            id: 'q1',
            type: 'single',
            prompt: 'What is your role?',
            required: true,
            hintText: 'Select your primary role',
            options: [
              { id: 'opt1', label: 'Developer' },
              { id: 'opt2', label: 'Designer' },
            ],
          },
        ],
      },
    };

    const mockCtx = {
      db: {
        query: vi.fn().mockReturnValue({
          withIndex: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnThis(),
            unique: vi.fn().mockResolvedValue(mockDraft),
          }),
        }),
      },
    } as unknown as MockQueryCtx;

    const context: EditorContextPayload = { scope: 'question', questionId: 'q1' };

    // Act
    const piece = await buildScopedContextPiece(mockCtx as QueryCtx, mockQuiz, context);

    // Assert
    expect(piece.content).toContain('q1');
    expect(piece.content).toContain('single');
    expect(piece.content).toContain('What is your role?');
    expect(piece.content).toContain('Select your primary role');
    expect(piece.content).toContain('Developer');
    expect(piece.content).toContain('Designer');
  });

  it('for scope=welcome, includes welcome config (title, subtitle, ctaLabel)', async () => {
    // Arrange
    const mockQuiz: Doc<'quizzes'> = {
      _id: 'quiz123' as Id<'quizzes'>,
      _creationTime: Date.now(),
      title: 'Test Quiz',
      purpose: 'Test purpose',
      businessProfileId: 'profile123' as Id<'businessProfiles'>,
      userId: 'user123',
      slug: 'test',
      activeReleaseId: null,
      creationJobId: null,
    };

    const mockDraft: Doc<'quizDrafts'> = {
      _id: 'draft123' as Id<'quizDrafts'>,
      _creationTime: Date.now(),
      quizId: 'quiz123' as Id<'quizzes'>,
      updatedAt: Date.now(),
      updatedBy: 'user123',
      payload: {
        C: {
          welcome: {
            enabled: true,
            layout: 'centered',
            title: 'Welcome to our quiz',
            subtitle: 'Find your perfect product',
            ctaLabel: 'Get Started',
          },
        },
      },
    };

    const mockCtx = {
      db: {
        query: vi.fn().mockReturnValue({
          withIndex: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnThis(),
            unique: vi.fn().mockResolvedValue(mockDraft),
          }),
        }),
      },
    } as unknown as MockQueryCtx;

    const context: EditorContextPayload = { scope: 'welcome' };

    // Act
    const piece = await buildScopedContextPiece(mockCtx as QueryCtx, mockQuiz, context);

    // Assert
    expect(piece.content).toContain('Welcome to our quiz');
    expect(piece.content).toContain('Find your perfect product');
    expect(piece.content).toContain('Get Started');
  });

  it('for scope=results, includes results config (stub for now)', async () => {
    // Arrange
    const mockQuiz: Doc<'quizzes'> = {
      _id: 'quiz123' as Id<'quizzes'>,
      _creationTime: Date.now(),
      title: 'Test Quiz',
      purpose: 'Test purpose',
      businessProfileId: 'profile123' as Id<'businessProfiles'>,
      userId: 'user123',
      slug: 'test',
      activeReleaseId: null,
      creationJobId: null,
    };

    const mockDraft: Doc<'quizDrafts'> = {
      _id: 'draft123' as Id<'quizDrafts'>,
      _creationTime: Date.now(),
      quizId: 'quiz123' as Id<'quizzes'>,
      updatedAt: Date.now(),
      updatedBy: 'user123',
      payload: {
        results: {
          prompt: 'Generate personalized recommendations',
          knobs: { length: 'medium', tone: 'professional' },
        },
      },
    };

    const mockCtx = {
      db: {
        query: vi.fn().mockReturnValue({
          withIndex: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnThis(),
            unique: vi.fn().mockResolvedValue(mockDraft),
          }),
        }),
      },
    } as unknown as MockQueryCtx;

    const context: EditorContextPayload = { scope: 'results' };

    // Act
    const piece = await buildScopedContextPiece(mockCtx as QueryCtx, mockQuiz, context);

    // Assert
    expect(piece.label).toBe('results_config');
    expect(piece.content).toContain('Prompt');
  });

  it('for scope=leads, includes leads config (stub for now)', async () => {
    // Arrange
    const mockQuiz: Doc<'quizzes'> = {
      _id: 'quiz123' as Id<'quizzes'>,
      _creationTime: Date.now(),
      title: 'Test Quiz',
      purpose: 'Test purpose',
      businessProfileId: 'profile123' as Id<'businessProfiles'>,
      userId: 'user123',
      slug: 'test',
      activeReleaseId: null,
      creationJobId: null,
    };

    const mockDraft: Doc<'quizDrafts'> = {
      _id: 'draft123' as Id<'quizDrafts'>,
      _creationTime: Date.now(),
      quizId: 'quiz123' as Id<'quizzes'>,
      updatedAt: Date.now(),
      updatedBy: 'user123',
      payload: {
        C: {
          lead: {
            fields: ['email', 'name'],
            customFields: [],
          },
        },
      },
    };

    const mockCtx = {
      db: {
        query: vi.fn().mockReturnValue({
          withIndex: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnThis(),
            unique: vi.fn().mockResolvedValue(mockDraft),
          }),
        }),
      },
    } as unknown as MockQueryCtx;

    const context: EditorContextPayload = { scope: 'leads' };

    // Act
    const piece = await buildScopedContextPiece(mockCtx as QueryCtx, mockQuiz, context);

    // Assert
    expect(piece.label).toBe('leads_config');
    expect(piece.content).toContain('Lead collection');
  });

  it('content is deterministic for same input', async () => {
    // Arrange
    const mockQuiz: Doc<'quizzes'> = {
      _id: 'quiz123' as Id<'quizzes'>,
      _creationTime: Date.now(),
      title: 'Test Quiz',
      purpose: 'Test purpose',
      businessProfileId: 'profile123' as Id<'businessProfiles'>,
      userId: 'user123',
      slug: 'test',
      activeReleaseId: null,
      creationJobId: null,
    };

    const mockDraft: Doc<'quizDrafts'> = {
      _id: 'draft123' as Id<'quizDrafts'>,
      _creationTime: Date.now(),
      quizId: 'quiz123' as Id<'quizzes'>,
      updatedAt: Date.now(),
      updatedBy: 'user123',
      payload: {
        Q: [{ id: 'q1', type: 'single', prompt: 'Question 1' }],
      },
    };

    const mockCtx = {
      db: {
        query: vi.fn().mockReturnValue({
          withIndex: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnThis(),
            unique: vi.fn().mockResolvedValue(mockDraft),
          }),
        }),
      },
    } as unknown as MockQueryCtx;

    const context: EditorContextPayload = { scope: 'question', questionId: 'q1' };

    // Act
    const piece1 = await buildScopedContextPiece(mockCtx as QueryCtx, mockQuiz, context);
    const piece2 = await buildScopedContextPiece(mockCtx as QueryCtx, mockQuiz, context);

    // Assert
    expect(piece1.label).toBe(piece2.label);
    expect(piece1.content).toBe(piece2.content);
  });
});

describe('packageSystemPrompt', () => {
  it('wraps context in XML tags', () => {
    // Arrange
    const context = 'This is context information';

    // Act
    const result = packageSystemPrompt(context);

    // Assert
    expect(result).toContain('<');
    expect(result).toContain('>');
    expect(result).toContain(context);
  });

  it('returns correctly formatted system message', () => {
    // Arrange
    const context = 'Business: Acme Corp\nPurpose: Find the right product';

    // Act
    const result = packageSystemPrompt(context);

    // Assert
    expect(result).toContain(context);
    expect(result.startsWith('<')).toBe(true);
    expect(result.endsWith('>')).toBe(true);
  });

  it('handles empty string input', () => {
    // Arrange
    const context = '';

    // Act
    const result = packageSystemPrompt(context);

    // Assert
    expect(result).toBeDefined();
    expect(typeof result).toBe('string');
    expect(result.length).toBeGreaterThan(0);
  });
});
