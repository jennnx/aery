import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { AIBusinessProfilingService } from '../ai-business-profiling.service';
import { createMockBindings } from '$/../test/helpers';
import type { AppBindings } from '$/core/types';
import {
  generateObject,
  generateText,
  type GenerateObjectResult,
  type GenerateTextResult,
} from 'ai';

// Mock the AI SDK functions
vi.mock('ai', () => ({
  generateObject: vi.fn(),
  generateText: vi.fn(),
}));

describe('AIBusinessProfilingService', () => {
  let service: AIBusinessProfilingService;
  let bindings: AppBindings;

  beforeEach(() => {
    bindings = createMockBindings();
    service = new AIBusinessProfilingService(
      bindings.llms.claude['claude-4-sonnet'],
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
        reasoning: 'This is a well-known company',
      };

      vi.mocked(generateObject).mockResolvedValue({
        object: mockResponse,
      } as unknown as GenerateObjectResult<typeof mockResponse>);

      const result =
        await service.classifyEntityLegitimacy('https://stripe.com');

      expect(result).toEqual(mockResponse);
      expect(generateObject).toHaveBeenCalledOnce();
    });

    it('should successfully classify a legitimate, unknown entity', async () => {
      const mockResponse = {
        isLegitimateEntity: true,
        isWellKnown: false,
        reasoning:
          'This appears to be a legitimate business, but not well-known',
      };

      vi.mocked(generateObject).mockResolvedValue({
        object: mockResponse,
      } as unknown as GenerateObjectResult<typeof mockResponse>);

      const result = await service.classifyEntityLegitimacy(
        'https://example-small-business.com'
      );

      expect(result).toEqual(mockResponse);
      expect(generateObject).toHaveBeenCalledOnce();
    });
  });

  describe('determineProfilingStrategy', () => {
    it('should return ABORT for non-legitimate entities', async () => {
      const aiResponse = {
        isLegitimateEntity: false,
        isWellKnown: false,
        reasoning: 'This is a joke website',
      };

      const result = await service.determineProfilingStrategy(
        'https://example.com',
        aiResponse
      );

      expect(result).toBe('ABORT');
    });

    it('should return ANALYZE_WITHOUT_RESEARCH for well-known entities', async () => {
      const aiResponse = {
        isLegitimateEntity: true,
        isWellKnown: true,
        reasoning: 'This is a well-known company',
      };

      const result = await service.determineProfilingStrategy(
        'https://stripe.com',
        aiResponse
      );

      expect(result).toBe('ANALYZE_WITHOUT_RESEARCH');
    });

    it('should return RESEARCH for legitimate but unknown entities', async () => {
      const aiResponse = {
        isLegitimateEntity: true,
        isWellKnown: false,
        reasoning: 'This is legitimate but not well-known',
      };

      const result = await service.determineProfilingStrategy(
        'https://example.com',
        aiResponse
      );

      expect(result).toBe('RESEARCH');
    });
  });

  describe('classifyBusinessEntity', () => {
    it('should complete the full business entity classification', async () => {
      const mockResponse = {
        isLegitimateEntity: true,
        isWellKnown: false,
        reasoning: 'This is legitimate but not well-known',
      };

      vi.mocked(generateObject).mockResolvedValue({
        object: mockResponse,
      } as unknown as GenerateObjectResult<typeof mockResponse>);

      const result = await service.classifyBusinessEntity(
        'https://example.com'
      );

      expect(result).toBe('RESEARCH');
      expect(generateObject).toHaveBeenCalledOnce();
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

      vi.mocked(generateText).mockResolvedValue({
        text: mockMarkdownReport,
      } as unknown as GenerateTextResult<Record<string, never>, string>);

      const result = await service.performBusinessResearch(
        'https://southerncandles.com'
      );

      expect(result).toBe(mockMarkdownReport);
      expect(generateText).toHaveBeenCalledOnce();
      expect(generateText).toHaveBeenCalledWith(
        expect.objectContaining({
          prompt: expect.stringContaining('https://southerncandles.com'),
        })
      );
    });

    it('should handle AI SDK errors properly', async () => {
      vi.mocked(generateText).mockRejectedValue(new Error('Network error'));

      await expect(
        service.performBusinessResearch('https://example.com')
      ).rejects.toThrow('Network error');

      expect(generateText).toHaveBeenCalledTimes(1);
    });

    it('should throw error after all retries fail', async () => {
      vi.mocked(generateText).mockRejectedValue(
        new Error('Persistent network error')
      );

      await expect(
        service.performBusinessResearch('https://example.com')
      ).rejects.toThrow('Persistent network error');

      expect(generateText).toHaveBeenCalledTimes(1); // AI SDK handles retries internally
    });

    it('should reject empty or invalid responses', async () => {
      vi.mocked(generateText).mockResolvedValue({
        text: '',
      } as unknown as GenerateTextResult<Record<string, never>, string>);

      await expect(
        service.performBusinessResearch('https://example.com')
      ).rejects.toThrow('Research returned empty response');

      expect(generateText).toHaveBeenCalledTimes(1);
    });
  });
});
