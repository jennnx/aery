import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { AIBusinessProfilingService } from '../ai-business-profiling.service';
import { createMockBindings } from '$/../test/helpers';
import type { AppBindings } from '$/core/types';

describe('AIBusinessProfilingService', () => {
  let service: AIBusinessProfilingService;
  let bindings: AppBindings;

  beforeEach(() => {
    bindings = createMockBindings();
    service = new AIBusinessProfilingService(
      bindings.llm,
      bindings.logger
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('classifyEntityLegitimacy', () => {
    it('should successfully classify a legitimate, well-known entity', async () => {
      const mockResponse = {
        isLegitimateEntity: true,
        isWellKnown: true,
        reasoning: 'This is a well-known company'
      };
      
      vi.mocked(bindings.llm.call).mockResolvedValue(JSON.stringify(mockResponse));

      const result = await service.classifyEntityLegitimacy('https://stripe.com');
      
      expect(result).toEqual(mockResponse);
      expect(bindings.llm.call).toHaveBeenCalledOnce();
    });

    it('should successfully classify a legitimate, unknown entity', async () => {
      const mockResponse = {
        isLegitimateEntity: true,
        isWellKnown: false,
        reasoning: 'This appears to be a legitimate business, but not well-known'
      };
      
      vi.mocked(bindings.llm.call).mockResolvedValue(JSON.stringify(mockResponse));

      const result = await service.classifyEntityLegitimacy('https://example-small-business.com');
      
      expect(result).toEqual(mockResponse);
    });
  });

  describe('determineProfilingStrategy', () => {
    it('should return ABORT for non-legitimate entities', async () => {
      const aiResponse = {
        isLegitimateEntity: false,
        isWellKnown: false,
        reasoning: 'This is a joke website'
      };

      const result = await service.determineProfilingStrategy('https://example.com', aiResponse);
      
      expect(result).toBe('ABORT');
    });

    it('should return ANALYZE_WITHOUT_RESEARCH for well-known entities', async () => {
      const aiResponse = {
        isLegitimateEntity: true,
        isWellKnown: true,
        reasoning: 'This is a well-known company'
      };

      const result = await service.determineProfilingStrategy('https://stripe.com', aiResponse);
      
      expect(result).toBe('ANALYZE_WITHOUT_RESEARCH');
    });

    it('should return RESEARCH for legitimate but unknown entities', async () => {
      const aiResponse = {
        isLegitimateEntity: true,
        isWellKnown: false,
        reasoning: 'This is legitimate but not well-known'
      };

      const result = await service.determineProfilingStrategy('https://example.com', aiResponse);
      
      expect(result).toBe('RESEARCH');
    });
  });

  describe('classifyBusinessEntity', () => {
    it('should complete the full business entity classification', async () => {
      const mockResponse = {
        isLegitimateEntity: true,
        isWellKnown: false,
        reasoning: 'This is legitimate but not well-known'
      };
      
      vi.mocked(bindings.llm.call).mockResolvedValue(JSON.stringify(mockResponse));

      const result = await service.classifyBusinessEntity('https://example.com');
      
      expect(result).toBe('RESEARCH');
      expect(bindings.llm.call).toHaveBeenCalledOnce();
    });
  });

  describe('performBusinessResearch', () => {
    it('should successfully perform business research and return Markdown report', async () => {
      const mockMarkdownReport = `## Business Overview
      
Southern Candles is a boutique candle manufacturer specializing in handcrafted, eco-friendly candles...

## Target Audience & Ideal Customer Profile

The primary customers are environmentally conscious consumers aged 25-45...

## Product & Service Offerings

- Soy-based candles in various scents
- Custom candle creation services
- Wholesale options for retailers...`;

      vi.mocked(bindings.llm.research).mockResolvedValue(mockMarkdownReport);

      const result = await service.performBusinessResearch('https://southerncandles.com');
      
      expect(result).toBe(mockMarkdownReport);
      expect(bindings.llm.research).toHaveBeenCalledOnce();
      expect(bindings.llm.research).toHaveBeenCalledWith(
        expect.stringContaining('https://southerncandles.com')
      );
    });

    it('should retry on failure and eventually succeed', async () => {
      const mockMarkdownReport = '## Business Overview\n\nSuccessful research report...';
      
      vi.mocked(bindings.llm.research)
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce(mockMarkdownReport);

      const result = await service.performBusinessResearch('https://example.com');
      
      expect(result).toBe(mockMarkdownReport);
      expect(bindings.llm.research).toHaveBeenCalledTimes(2);
    });

    it('should throw error after all retries fail', async () => {
      vi.mocked(bindings.llm.research)
        .mockRejectedValue(new Error('Persistent network error'));

      await expect(
        service.performBusinessResearch('https://example.com')
      ).rejects.toThrow('Persistent network error');
      
      expect(bindings.llm.research).toHaveBeenCalledTimes(3); // Initial + 2 retries
    });

    it('should reject empty or invalid responses', async () => {
      vi.mocked(bindings.llm.research)
        .mockResolvedValueOnce('')
        .mockResolvedValueOnce('   ')
        .mockResolvedValueOnce('Valid markdown report');

      const result = await service.performBusinessResearch('https://example.com');
      
      expect(result).toBe('Valid markdown report');
      expect(bindings.llm.research).toHaveBeenCalledTimes(3);
    });
  });
});