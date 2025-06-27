import type { AppBindings } from '$/core/app/types';
import type { BusinessProfile } from '$/generated/prisma/client';
import type { Job as BullJob } from 'bullmq';
import {
  type MockedObject,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { createMockBindings } from '../../../../../test/helpers';
import { AIBusinessProfilingService } from '../../ai-business-profiling.service';
import type { BusinessProfileData } from '../../business-profile.schemas';
import { BusinessProfileService } from '../../business-profile.service';
import ProfileBusinessJob, {
  type ProfileBusinessPayload,
} from '../profile-business.job';

// Mock the AI services to avoid long-running operations
vi.mock('../../ai-business-profiling.service');
vi.mock('../../business-profile.service');

describe('ProfileBusinessJob Integration Test', () => {
  let job: ProfileBusinessJob;
  let bindings: AppBindings;
  let mockBusinessProfileService: MockedObject<BusinessProfileService>;
  let mockAIProfilingService: MockedObject<AIBusinessProfilingService>;

  const mockBusinessProfileData: BusinessProfileData = {
    businessOverview: 'Test company that provides testing services',
    category: 'b2b-saas',
    idealCustomerProfile: [
      'Software developers who need testing solutions',
      'QA teams looking for automated testing tools',
    ],
    productAndPricingSummary:
      'Offers testing platform with freemium model starting at $29/month',
    brandVoiceTone:
      'Professional and technical tone with a focus on reliability and innovation',
  };

  const mockBusinessProfile: BusinessProfile = {
    id: 'test-profile-id',
    userId: 'test-user-id',
    name: 'Test Business Profile',
    logoUrl: null,
    websiteUrl: 'https://example.com',
    category: null,
    businessOverview: null,
    idealCustomerProfile: [],
    productAndPricingSummary: null,
    brandVoiceTone: null,
    summary: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    isProfilingComplete: false,
    isDeleted: false,
  };

  const createMockBullJob = (
    payload: ProfileBusinessPayload
  ): BullJob<{ payload: ProfileBusinessPayload }> =>
    ({
      data: { payload },
      id: 'test-job-id',
      name: 'profile-business',
      opts: {},
      updateProgress: vi.fn(),
    }) as unknown as BullJob<{ payload: ProfileBusinessPayload }>;

  beforeEach(() => {
    bindings = createMockBindings();
    job = new ProfileBusinessJob(bindings);

    // Setup mocks
    mockBusinessProfileService = vi.mocked(
      new BusinessProfileService(
        bindings.prisma,
        bindings.logger,
        bindings.redis
      )
    );

    mockAIProfilingService = vi.mocked(
      new AIBusinessProfilingService(
        bindings.logger,
        bindings.llms,
        bindings.perplexity,
        bindings.prisma,
        bindings.redis
      )
    );

    // Mock constructor calls within the job
    vi.mocked(AIBusinessProfilingService).mockImplementation(
      () => mockAIProfilingService
    );
    vi.mocked(BusinessProfileService).mockImplementation(
      () => mockBusinessProfileService
    );

    vi.clearAllMocks();
  });

  describe('Successful Profiling Workflows', () => {
    it('should successfully complete profiling for well-known business (ANALYZE_WITHOUT_RESEARCH)', async () => {
      const payload: ProfileBusinessPayload = {
        url: 'https://nike.com',
        businessProfileId: 'test-profile-id',
      };

      // Mock AI classification
      mockAIProfilingService.classifyBusinessEntity.mockResolvedValue(
        'ANALYZE_WITHOUT_RESEARCH'
      );

      // Mock translation
      mockAIProfilingService.translateToBusinessProfileData.mockResolvedValue(
        mockBusinessProfileData
      );

      // Mock successful update
      mockBusinessProfileService.unsafe_updateWithoutUserIdCheck.mockResolvedValue(
        {
          ...mockBusinessProfile,
          ...mockBusinessProfileData,
          isProfilingComplete: true,
          summary: undefined,
        }
      );

      const bullJob = createMockBullJob(payload);
      await job.handle(bullJob);

      // Verify the flow
      expect(
        mockAIProfilingService.classifyBusinessEntity
      ).toHaveBeenCalledWith(payload.url);
      expect(
        mockAIProfilingService.performBusinessResearch
      ).not.toHaveBeenCalled(); // Should skip research for well-known
      expect(
        mockAIProfilingService.translateToBusinessProfileData
      ).toHaveBeenCalledWith(
        payload.url,
        'ANALYZE_WITHOUT_RESEARCH',
        undefined
      );
      expect(
        mockBusinessProfileService.unsafe_updateWithoutUserIdCheck
      ).toHaveBeenCalledWith(payload.businessProfileId, {
        ...mockBusinessProfileData,
        isProfilingComplete: true,
        summary: undefined,
      });

      // Verify logging
      expect(bindings.logger.info).toHaveBeenCalledWith(
        { url: payload.url, businessProfileId: payload.businessProfileId },
        'Starting business profile job'
      );
      expect(bindings.logger.info).toHaveBeenCalledWith(
        { businessProfileId: mockBusinessProfile.id },
        'Successfully profiled and updated business profile.'
      );
    });

    it('should successfully complete profiling with research (RESEARCH)', async () => {
      const payload: ProfileBusinessPayload = {
        url: 'https://unknown-startup.com',
        businessProfileId: 'test-profile-id',
      };

      const mockResearchReport = `
        # Business Analysis Report
        ## Overview
        Unknown Startup is a SaaS company providing project management tools.
        ## Target Market
        Small to medium businesses in the tech sector.
        ## Products & Pricing
        Basic plan at $19/month, Pro plan at $49/month.
      `;

      // Mock AI classification requiring research
      mockAIProfilingService.classifyBusinessEntity.mockResolvedValue(
        'RESEARCH'
      );

      // Mock research
      mockAIProfilingService.performBusinessResearch.mockResolvedValue(
        mockResearchReport
      );

      // Mock translation
      mockAIProfilingService.translateToBusinessProfileData.mockResolvedValue(
        mockBusinessProfileData
      );

      // Mock successful update
      mockBusinessProfileService.unsafe_updateWithoutUserIdCheck.mockResolvedValue(
        {
          ...mockBusinessProfile,
          ...mockBusinessProfileData,
          isProfilingComplete: true,
          summary: undefined,
        }
      );

      const bullJob = createMockBullJob(payload);
      await job.handle(bullJob);

      // Verify the full research flow
      expect(
        mockAIProfilingService.classifyBusinessEntity
      ).toHaveBeenCalledWith(payload.url);
      expect(
        mockAIProfilingService.performBusinessResearch
      ).toHaveBeenCalledWith(payload.url, bindings.perplexity);
      expect(
        mockAIProfilingService.translateToBusinessProfileData
      ).toHaveBeenCalledWith(payload.url, 'RESEARCH', mockResearchReport);
      expect(
        mockBusinessProfileService.unsafe_updateWithoutUserIdCheck
      ).toHaveBeenCalledWith(payload.businessProfileId, {
        ...mockBusinessProfileData,
        isProfilingComplete: true,
        summary: undefined,
      });
    });
  });

  describe('Abort Scenarios', () => {
    it('should abort profiling when AI classifies entity as not legitimate', async () => {
      const payload: ProfileBusinessPayload = {
        url: 'https://suspicious-site.com',
        businessProfileId: 'test-profile-id',
      };

      // Mock AI classification as abort
      mockAIProfilingService.classifyBusinessEntity.mockResolvedValue('ABORT');

      const bullJob = createMockBullJob(payload);
      await job.handle(bullJob);

      // Verify abort flow
      expect(
        mockAIProfilingService.classifyBusinessEntity
      ).toHaveBeenCalledWith(payload.url);
      expect(
        mockAIProfilingService.performBusinessResearch
      ).not.toHaveBeenCalled();
      expect(
        mockAIProfilingService.translateToBusinessProfileData
      ).not.toHaveBeenCalled();
      expect(
        mockBusinessProfileService.unsafe_updateWithoutUserIdCheck
      ).not.toHaveBeenCalled();

      // Verify warning log
      expect(bindings.logger.warn).toHaveBeenCalledWith(
        { businessProfileId: payload.businessProfileId, url: payload.url },
        'Profiling aborted based on AI classification. Marking as failed.'
      );
    });
  });

  describe('Error Handling', () => {
    it('should handle classification failure gracefully', async () => {
      const payload: ProfileBusinessPayload = {
        url: 'https://example.com',
        businessProfileId: 'test-profile-id',
      };

      const classificationError = new Error('AI classification failed');
      mockAIProfilingService.classifyBusinessEntity.mockRejectedValue(
        classificationError
      );

      const bullJob = createMockBullJob(payload);
      await job.handle(bullJob);

      // Verify error handling
      expect(bindings.logger.error).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            message: 'AI classification failed',
          }),
          businessProfileId: payload.businessProfileId,
          url: payload.url,
        }),
        'Failed to classify business entity. Aborting job.'
      );

      // Verify no further processing
      expect(
        mockAIProfilingService.performBusinessResearch
      ).not.toHaveBeenCalled();
      expect(
        mockBusinessProfileService.unsafe_updateWithoutUserIdCheck
      ).not.toHaveBeenCalled();
    });

    it('should handle research failure gracefully', async () => {
      const payload: ProfileBusinessPayload = {
        url: 'https://example.com',
        businessProfileId: 'test-profile-id',
      };

      const researchError = new Error('Research API failed');

      // Mock successful classification but failed research
      mockAIProfilingService.classifyBusinessEntity.mockResolvedValue(
        'RESEARCH'
      );
      mockAIProfilingService.performBusinessResearch.mockRejectedValue(
        researchError
      );

      const bullJob = createMockBullJob(payload);
      await job.handle(bullJob);

      // Verify error handling
      expect(bindings.logger.error).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            message: 'Research API failed',
          }),
          businessProfileId: payload.businessProfileId,
          url: payload.url,
        }),
        'Business research failed. Aborting job.'
      );

      // Verify no further processing
      expect(
        mockAIProfilingService.translateToBusinessProfileData
      ).not.toHaveBeenCalled();
      expect(
        mockBusinessProfileService.unsafe_updateWithoutUserIdCheck
      ).not.toHaveBeenCalled();
    });

    it('should handle translation failure gracefully', async () => {
      const payload: ProfileBusinessPayload = {
        url: 'https://example.com',
        businessProfileId: 'test-profile-id',
      };

      const translationError = new Error('Translation failed');

      // Mock successful classification but failed translation
      mockAIProfilingService.classifyBusinessEntity.mockResolvedValue(
        'ANALYZE_WITHOUT_RESEARCH'
      );
      mockAIProfilingService.translateToBusinessProfileData.mockRejectedValue(
        translationError
      );

      const bullJob = createMockBullJob(payload);
      await job.handle(bullJob);

      // Verify error handling
      expect(bindings.logger.error).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            message: 'Translation failed',
          }),
          businessProfileId: payload.businessProfileId,
          url: payload.url,
        }),
        'Failed to translate research to business profile data. Aborting job.'
      );

      // Verify no database update
      expect(
        mockBusinessProfileService.unsafe_updateWithoutUserIdCheck
      ).not.toHaveBeenCalled();
    });

    it('should throw error when database update fails (for retry)', async () => {
      const payload: ProfileBusinessPayload = {
        url: 'https://example.com',
        businessProfileId: 'test-profile-id',
      };

      // Mock successful AI processing
      mockAIProfilingService.classifyBusinessEntity.mockResolvedValue(
        'ANALYZE_WITHOUT_RESEARCH'
      );
      mockAIProfilingService.translateToBusinessProfileData.mockResolvedValue(
        mockBusinessProfileData
      );

      // Mock database update failure
      mockBusinessProfileService.unsafe_updateWithoutUserIdCheck.mockResolvedValue(
        null
      );

      const bullJob = createMockBullJob(payload);

      // Expect the job to throw (for BullMQ retry)
      await expect(job.handle(bullJob)).rejects.toThrow(
        'Database update returned null result'
      );

      // Verify error logging
      expect(bindings.logger.error).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            message: 'Database update returned null result',
          }),
          businessProfileId: payload.businessProfileId,
        }),
        'Failed to update business profile - null result returned.'
      );
    });
  });

  describe('Research Retry Logic', () => {
    it('should retry research operation when it fails initially', async () => {
      const payload: ProfileBusinessPayload = {
        url: 'https://example.com',
        businessProfileId: 'test-profile-id',
      };

      const mockResearchReport = 'Successful research on retry';

      // Mock AI classification requiring research
      mockAIProfilingService.classifyBusinessEntity.mockResolvedValue(
        'RESEARCH'
      );

      // Mock research failing first time, succeeding on retry
      mockAIProfilingService.performBusinessResearch
        .mockRejectedValueOnce(new Error('Network timeout'))
        .mockResolvedValueOnce(mockResearchReport);

      // Mock successful translation and update
      mockAIProfilingService.translateToBusinessProfileData.mockResolvedValue(
        mockBusinessProfileData
      );
      mockBusinessProfileService.unsafe_updateWithoutUserIdCheck.mockResolvedValue(
        {
          ...mockBusinessProfile,
          ...mockBusinessProfileData,
          isProfilingComplete: true,
          summary: undefined,
        }
      );

      const bullJob = createMockBullJob(payload);
      await job.handle(bullJob);

      // Verify research was called twice (original + 1 retry)
      expect(
        mockAIProfilingService.performBusinessResearch
      ).toHaveBeenCalledTimes(2);

      // Verify successful completion
      expect(
        mockBusinessProfileService.unsafe_updateWithoutUserIdCheck
      ).toHaveBeenCalledWith(payload.businessProfileId, {
        ...mockBusinessProfileData,
        isProfilingComplete: true,
        summary: undefined,
      });
    });
  });

  describe('Data Validation', () => {
    it('should handle data with all required fields', async () => {
      const payload: ProfileBusinessPayload = {
        url: 'https://example.com',
        businessProfileId: 'test-profile-id',
      };

      const completeBusinessProfileData: BusinessProfileData = {
        businessOverview:
          'Complete business overview with all necessary details',
        category: 'ecommerce-store',
        idealCustomerProfile: [
          'Primary customer segment with detailed demographics',
          'Secondary customer segment with behavioral patterns',
          'Tertiary niche market with specific use cases',
        ],
        productAndPricingSummary:
          'Comprehensive product lineup with detailed pricing tiers and value propositions',
        brandVoiceTone:
          'Professional and approachable tone with emphasis on quality and customer satisfaction',
      };

      mockAIProfilingService.classifyBusinessEntity.mockResolvedValue(
        'ANALYZE_WITHOUT_RESEARCH'
      );
      mockAIProfilingService.translateToBusinessProfileData.mockResolvedValue(
        completeBusinessProfileData
      );
      mockBusinessProfileService.unsafe_updateWithoutUserIdCheck.mockResolvedValue(
        {
          ...mockBusinessProfile,
          ...completeBusinessProfileData,
          isProfilingComplete: true,
          summary: undefined,
        }
      );

      const bullJob = createMockBullJob(payload);
      await job.handle(bullJob);

      // Verify the complete data is passed to the update
      expect(
        mockBusinessProfileService.unsafe_updateWithoutUserIdCheck
      ).toHaveBeenCalledWith(payload.businessProfileId, {
        ...completeBusinessProfileData,
        isProfilingComplete: true,
        summary: undefined,
      });
    });
  });
});
