import { loadEnv } from '$/core/infrastructure/env';
import { createLLMs } from '$/core/services/llms';
import type { PrismaClient } from '$/generated/prisma/client';
import type { PerplexityService } from '$/services/perplexity.service';
import type { GenerateObjectResult, LanguageModel } from 'ai';
import { generateObject } from 'ai';
import type { Redis } from 'ioredis';
import type { Logger } from 'pino';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AIBusinessProfilingService } from '../ai-business-profiling.service';
import {
  TRANSLATE_RESEARCH_PROMPT,
  TRANSLATE_WELLKNOWN_PROMPT,
} from '../business-profile.prompts';
import type { BusinessProfileData } from '../business-profile.schemas';

// Mock the AI SDK
vi.mock('ai', () => ({
  generateObject: vi.fn(),
}));

describe('AIBusinessProfilingService', () => {
  let service: AIBusinessProfilingService;
  let mockModel: LanguageModel;
  let mockLogger: Logger;
  let mockPerplexity: PerplexityService;
  let mockPrisma: PrismaClient;
  let mockRedis: Redis;

  beforeEach(() => {
    vi.clearAllMocks();

    // Create mock model
    mockModel = {} as LanguageModel;

    // Create mock logger
    mockLogger = {
      debug: vi.fn(),
      info: vi.fn(),
      warn: vi.fn(),
      error: vi.fn(),
    } as unknown as Logger;

    // Create mock dependencies
    mockPerplexity = {} as PerplexityService;
    mockPrisma = {} as PrismaClient;
    mockRedis = {} as Redis;

    service = new AIBusinessProfilingService(
      mockLogger,
      createLLMs(loadEnv()),
      mockPerplexity,
      mockPrisma,
      mockRedis
    );
  });

  describe('translateToBusinessProfileData', () => {
    const mockBusinessProfileData = {
      businessOverview: 'Test company overview',
      category: 'B2B SaaS' as const,
      idealCustomerProfile: ['Customer persona 1', 'Customer persona 2'],
      productAndPricingSummary: 'Test pricing summary',
    };

    it('should use research translation prompt when strategy is RESEARCH with report', async () => {
      const url = 'https://example.com';
      const researchReport =
        '## Business Overview\nThis is a test research report...';

      vi.mocked(generateObject).mockResolvedValueOnce({
        object: mockBusinessProfileData,
        finishReason: 'stop',
        usage: { promptTokens: 100, completionTokens: 50, totalTokens: 150 },
      } as unknown as GenerateObjectResult<BusinessProfileData>);

      const result = await service.translateToBusinessProfileData(
        url,
        'RESEARCH',
        researchReport,
        mockModel
      );

      expect(generateObject).toHaveBeenCalledWith({
        model: mockModel,
        schema: expect.any(Object), // BusinessProfileDataSchema
        prompt: TRANSLATE_RESEARCH_PROMPT(researchReport),
      });

      expect(result).toEqual(mockBusinessProfileData);
      expect(mockLogger.debug).toHaveBeenCalledWith(
        { url, reportLength: researchReport.length },
        'Using research translation prompt'
      );
    });

    it('should use well-known brand prompt when strategy is ANALYZE_WITHOUT_RESEARCH', async () => {
      const url = 'https://nike.com';

      vi.mocked(generateObject).mockResolvedValueOnce({
        object: mockBusinessProfileData,
        finishReason: 'stop',
        usage: { promptTokens: 100, completionTokens: 50, totalTokens: 150 },
      } as unknown as GenerateObjectResult<BusinessProfileData>);

      const result = await service.translateToBusinessProfileData(
        url,
        'ANALYZE_WITHOUT_RESEARCH',
        undefined,
        mockModel
      );

      expect(generateObject).toHaveBeenCalledWith({
        model: mockModel,
        schema: expect.any(Object), // BusinessProfileDataSchema
        prompt: TRANSLATE_WELLKNOWN_PROMPT(url),
      });

      expect(result).toEqual(mockBusinessProfileData);
      expect(mockLogger.debug).toHaveBeenCalledWith(
        { url },
        'Using well-known brand translation prompt'
      );
    });

    it('should throw error for invalid state', async () => {
      const url = 'https://example.com';

      await expect(
        service.translateToBusinessProfileData(
          url,
          'ABORT',
          undefined,
          mockModel
        )
      ).rejects.toThrow(
        'Invalid translation state: strategy=ABORT, hasReport=false'
      );

      expect(mockLogger.error).toHaveBeenCalledWith(
        expect.objectContaining({
          url,
          profilingStrategy: 'ABORT',
          hasResearchReport: false,
        }),
        'Invalid state for business profile translation'
      );
    });

    it('should throw error when RESEARCH strategy is used without report', async () => {
      const url = 'https://example.com';

      await expect(
        service.translateToBusinessProfileData(
          url,
          'RESEARCH',
          undefined,
          mockModel
        )
      ).rejects.toThrow(
        'Invalid translation state: strategy=RESEARCH, hasReport=false'
      );
    });

    it('should handle API errors gracefully', async () => {
      const url = 'https://example.com';
      const error = new Error('API call failed');

      vi.mocked(generateObject).mockRejectedValueOnce(error);

      await expect(
        service.translateToBusinessProfileData(url, 'ANALYZE_WITHOUT_RESEARCH')
      ).rejects.toThrow('API call failed');

      expect(mockLogger.error).toHaveBeenCalledWith(
        {
          url,
          profilingStrategy: 'ANALYZE_WITHOUT_RESEARCH',
          error: 'API call failed',
        },
        'Business profile translation failed'
      );
    });

    it('should log successful translation with metadata', async () => {
      const url = 'https://example.com';

      vi.mocked(generateObject).mockResolvedValueOnce({
        object: mockBusinessProfileData,
        finishReason: 'stop',
        usage: { promptTokens: 100, completionTokens: 50, totalTokens: 150 },
      } as unknown as GenerateObjectResult<BusinessProfileData>);

      await service.translateToBusinessProfileData(
        url,
        'ANALYZE_WITHOUT_RESEARCH',
        undefined,
        mockModel
      );

      expect(mockLogger.debug).toHaveBeenCalledWith(
        {
          url,
          profilingStrategy: 'ANALYZE_WITHOUT_RESEARCH',
          category: 'B2B SaaS',
          customerPersonaCount: 2,
          overviewLength: mockBusinessProfileData.businessOverview.length,
          pricingSummaryLength:
            mockBusinessProfileData.productAndPricingSummary.length,
        },
        'Business profile translation completed successfully'
      );
    });
  });
});
