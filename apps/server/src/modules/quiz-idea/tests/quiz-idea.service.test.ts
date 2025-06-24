import { createMockBindings } from '$/../test/helpers';
import type { AppBindings } from '$/core/types';
import { beforeEach, describe, expect, it } from 'vitest';
import { QuizIdeaService } from '../quiz-idea.service';

describe('QuizIdeaService', () => {
  let service: QuizIdeaService;
  let bindings: AppBindings;

  beforeEach(() => {
    bindings = createMockBindings();
    service = new QuizIdeaService(bindings.logger);
  });

  it('should create a quiz-idea', async () => {
    // TODO: Implement test
    expect(true).toBe(true);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
