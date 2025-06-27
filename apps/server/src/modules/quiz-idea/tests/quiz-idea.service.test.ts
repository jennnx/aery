import { createMockBindings } from '$/../test/helpers';
import type { AppBindings } from '$/core/app/types';
import { QuizType, type User } from '$/generated/prisma/client';
import { beforeEach, describe, expect, it } from 'vitest';
import { QuizIdeaService } from '../quiz-idea.service';

describe('QuizIdeaService', () => {
  let service: QuizIdeaService;
  let bindings: AppBindings;
  let mockUser: User;
  let mockActiveBusinessProfileId: string;

  beforeEach(() => {
    bindings = createMockBindings();
    mockUser = {
      id: 'test-user-id',
      workosId: 'test-workos-id',
      firstName: 'Test',
      lastName: 'User',
      email: 'test@example.com',
      profilePictureUrl: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    mockActiveBusinessProfileId = 'test-business-profile-id';
    service = new QuizIdeaService(
      bindings.prisma,
      bindings.logger,
      mockUser,
      mockActiveBusinessProfileId
    );
  });

  it('should create a quiz-idea', async () => {
    // TODO: Implement proper test for quiz ideas with quiz types
    expect(QuizType.STATIC).toBe('STATIC');
    expect(QuizType.DYNAMIC).toBe('DYNAMIC');
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
