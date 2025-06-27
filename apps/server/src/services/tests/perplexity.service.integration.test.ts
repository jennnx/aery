import type { AppBindings } from '$/core/app/types';
import { createMockBindings } from 'test/helpers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PerplexityService } from '../perplexity.service';

describe('AIBusinessProfilingService', () => {
  let service: PerplexityService;
  let bindings: AppBindings;

  beforeEach(() => {
    bindings = createMockBindings();
    service = new PerplexityService(bindings.env, bindings.logger);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('performResearch', () => {
    it('should return content with thinking separated', async () => {
      const result = await service.performResearch(
        'Give me a brief overview on the historic capitols of France.',
        { reasoning_effort: 'low' }
      );
      console.log('Content:', result.content);
      console.log('Thinking length:', result.thinking.length);
      console.log('Citations:', result.citations.length);

      expect(result.content).toBeDefined();
      expect(result.thinking).toBeDefined();
      expect(result.content.toLowerCase()).toContain('paris');
      expect(result.content.toLowerCase()).toContain('versailles');
      expect(result.citations).toBeDefined();
      expect(result.searchResults).toBeDefined();
    }, 45000);
  });
});
