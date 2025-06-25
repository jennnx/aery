import { createMockBindings } from '$/../test/helpers';
import type { AppBindings } from '$/core/types';
import { QuizType } from '$/generated/prisma/client';
import { beforeEach, describe, expect, it } from 'vitest';
import { QuizIdeaService } from '../quiz-idea.service';

describe('QuizIdeaService', () => {
  let service: QuizIdeaService;
  let bindings: AppBindings;

  beforeEach(() => {
    bindings = createMockBindings();
    service = new QuizIdeaService(bindings.prisma, bindings.logger);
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
