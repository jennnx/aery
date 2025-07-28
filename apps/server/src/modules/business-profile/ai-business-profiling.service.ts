import type { AppBindings } from '$/core/app/types';
import { ForbiddenError } from '$/core/infrastructure/errors';
import { safe } from '$/core/infrastructure/safe';
import type { LLMs } from '$/core/services/llms';
import type {
  BusinessProfile,
  PrismaClient,
  User,
} from '$/generated/prisma/client';
import type { PerplexityService } from '$/services/perplexity.service';
import { type LanguageModel, generateObject } from 'ai';
import type { Redis } from 'ioredis';
import type { Logger } from 'pino';
import {
  AI_SANITY_CHECK_PROMPT,
  BUSINESS_RESEARCH_PROMPT,
  GENERATE_SUMMARY_PROMPT,
  TRANSLATE_RESEARCH_PROMPT,
  TRANSLATE_WELLKNOWN_PROMPT,
} from './business-profile.prompts';
import {
  type AISanityCheckResponse,
  AISanityCheckResponseSchema,
  type BusinessProfileData,
  BusinessProfileDataSchema,
  type BusinessProfileSummary,
  BusinessProfileSummarySchema,
  type BusinessProfilingStrategy,
} from './business-profile.schemas';
import { BusinessProfileService } from './business-profile.service';
import ProfileBusinessJob from './jobs/profile-business.job';

export class AIBusinessProfilingService {
  constructor(
    private logger: Logger,
    private llms: LLMs,
    private perplexity: PerplexityService,
    private prisma: PrismaClient,
    private redis: Redis
  ) {}

  async classifyEntityLegitimacy(url: string): Promise<AISanityCheckResponse> {
    const prompt = AI_SANITY_CHECK_PROMPT(url);

    this.logger.debug({ url }, 'Performing AI sanity check');

    const [ok, result] = await safe(
      generateObject({
        model: this.llms.google['gemini-2.0-flash'],
        schema: AISanityCheckResponseSchema,
        prompt,
      })
    );

    if (!ok) {
      this.logger.error(
        { url, error: result.message },
        'AI sanity check failed'
      );
      throw result;
    }

    this.logger.debug(
      { url, response: result.object },
      'AI sanity check completed successfully'
    );

    return result.object;
  }

  async determineProfilingStrategy(
    url: string,
    aiResponse: AISanityCheckResponse
  ): Promise<BusinessProfilingStrategy> {
    this.logger.debug(
      { url, aiResponse },
      'Determining profiling strategy based on AI classification'
    );

    // If not a legitimate entity, abort the profiling process
    if (!aiResponse.isLegitimateEntity) {
      this.logger.warn(
        { url, reasoningText: aiResponse.reasoningText },
        'Aborting profiling - not a legitimate entity'
      );
      return 'ABORT';
    }

    // If legitimate entity and well-known, we can analyze without web research
    if (aiResponse.isLegitimateEntity && aiResponse.isWellKnown) {
      this.logger.debug(
        { url, reasoningText: aiResponse.reasoningText },
        'Well-known entity detected - will analyze without web research'
      );
      return 'ANALYZE_WITHOUT_RESEARCH';
    }

    // If legitimate entity but not well-known, we need to research first
    if (aiResponse.isLegitimateEntity && !aiResponse.isWellKnown) {
      this.logger.debug(
        { url, reasoningText: aiResponse.reasoningText },
        'Unknown entity detected - will perform web research before analysis'
      );
      return 'RESEARCH';
    }

    // This should never happen given the logic above, but adding for completeness
    this.logger.warn(
      { url, aiResponse },
      'Unexpected AI response state, defaulting to ABORT'
    );
    return 'ABORT';
  }

  /**
   * Classifies a business entity and determines the appropriate profiling strategy
   * Returns the profiling strategy or throws if classification fails
   */
  async classifyBusinessEntity(
    url: string
  ): Promise<BusinessProfilingStrategy> {
    this.logger.debug({ url }, 'Starting business entity classification');

    // Perform AI-powered entity classification
    const aiResponse = await this.classifyEntityLegitimacy(url);

    // Determine the appropriate profiling strategy based on classification
    const profilingStrategy = await this.determineProfilingStrategy(
      url,
      aiResponse
    );

    this.logger.debug(
      { url, aiResponse, profilingStrategy },
      'Business entity classification completed'
    );

    return profilingStrategy;
  }

  /**
   * Performs comprehensive business research using Perplexity AI
   * Returns a detailed Markdown report about the business
   * This method is typically called when the profiling strategy is 'RESEARCH'
   */
  async performBusinessResearch(
    url: string,
    perplexity: PerplexityService
  ): Promise<string> {
    this.logger.debug(
      { url },
      'Starting comprehensive business research with Perplexity'
    );

    const prompt = BUSINESS_RESEARCH_PROMPT(url);

    const [ok, result] = await safe(
      perplexity.performResearch(prompt, {
        reasoning_effort: 'high',
        max_tokens: 4000,
        temperature: 0.1,
      })
    );

    if (!ok) {
      this.logger.error(
        { url, error: result.message },
        'Business research failed'
      );
      throw result;
    }

    // Validate that we got a non-empty response
    if (!result.content || result.content.trim().length === 0) {
      const error = new Error('Research returned empty response');
      this.logger.error(
        { url, error: error.message },
        'Business research failed'
      );
      throw error;
    }

    this.logger.debug(
      {
        url,
        reportLength: result.content.length,
        reportPreview: `${result.content.substring(0, 200)}...`,
      },
      'Business research completed successfully with Perplexity'
    );

    return result.content;
  }

  /**
   * Translates business information into structured data for the database
   * Uses different prompts based on whether the business is well-known or required research
   * Returns structured data ready for database update
   */
  async translateToBusinessProfileData(
    url: string,
    profilingStrategy: BusinessProfilingStrategy,
    researchReport?: string,
    model?: LanguageModel
  ): Promise<BusinessProfileData> {
    this.logger.debug(
      { url, profilingStrategy, hasResearchReport: !!researchReport },
      'Starting business profile data translation'
    );

    // Determine which prompt to use based on the profiling strategy
    let prompt: string;

    if (profilingStrategy === 'RESEARCH' && researchReport) {
      // Use research translation prompt when we have a research report
      prompt = TRANSLATE_RESEARCH_PROMPT(researchReport);
      this.logger.debug(
        { url, reportLength: researchReport.length },
        'Using research translation prompt'
      );
    } else if (profilingStrategy === 'ANALYZE_WITHOUT_RESEARCH') {
      // Use well-known brand prompt when no research was needed
      prompt = TRANSLATE_WELLKNOWN_PROMPT(url);
      this.logger.debug({ url }, 'Using well-known brand translation prompt');
    } else {
      // This shouldn't happen in normal flow, but handle it gracefully
      const error = new Error(
        `Invalid translation state: strategy=${profilingStrategy}, hasReport=${!!researchReport}`
      );
      this.logger.error(
        { url, profilingStrategy, hasResearchReport: !!researchReport, error },
        'Invalid state for business profile translation'
      );
      throw error;
    }

    const [ok, result] = await safe(
      generateObject({
        model: model ?? this.llms.openai['o4-mini'],
        schema: BusinessProfileDataSchema,
        prompt,
      })
    );

    if (!ok) {
      this.logger.error(
        {
          url,
          profilingStrategy,
          error: result.message,
        },
        'Business profile translation failed'
      );
      throw result;
    }

    this.logger.debug(
      {
        url,
        profilingStrategy,
        category: result.object.category,
        customerPersonaCount: result.object.idealCustomerProfile.length,
        overviewLength: result.object.businessOverview.length,
        pricingSummaryLength: result.object.productAndPricingSummary.length,
      },
      'Business profile translation completed successfully'
    );

    return result.object;
  }

  /**
   * Starts a business profiling job for the given user and business profile.
   * This method validates the business profile, checks if profiling is needed,
   * and dispatches the profiling job if appropriate.
   */
  async startProfilingJob(
    userId: User['id'],
    businessProfileId: BusinessProfile['id']
  ) {
    this.logger.debug(
      { userId, businessProfileId },
      'Attempting to start profiling job'
    );

    const businessProfileService = new BusinessProfileService(
      this.prisma,
      this.logger,
      this.redis
    );

    const [ok, profile] = await safe(
      businessProfileService.findById(userId, businessProfileId)
    );

    if (!ok) {
      // This will be an AppError from the safe wrapper
      return [false, profile];
    }

    if (!profile) {
      // Handle case where profile is not found for the user
      this.logger.warn(
        { userId, businessProfileId },
        'Business profile not found for user.'
      );
      return [false, new ForbiddenError('Business profile not found')];
    }

    if (profile.isProfilingComplete) {
      this.logger.warn(
        { businessProfileId },
        'Profiling already complete for this profile.'
      );
      // Or maybe return an error? For now, just exit.
      return [true, profile];
    }

    if (!profile.websiteUrl) {
      this.logger.error(
        { businessProfileId },
        'Business profile has no URL to profile.'
      );
      return [false, new Error('Business profile has no URL to profile.')];
    }

    const bindings = {
      logger: this.logger,
      llms: this.llms,
      perplexity: this.perplexity,
      prisma: this.prisma,
      redis: this.redis,
    } as AppBindings;
    const job = new ProfileBusinessJob(bindings);
    const bullJob = await job.dispatch({
      url: profile.websiteUrl,
      businessProfileId: profile.id,
    });

    // Store the BullMQ job ID so clients can poll for progress (7-day TTL)
    const redisKey = BusinessProfileService.profilingJobRedisKey(profile.id);
    await this.redis.set(redisKey, String(bullJob.id), 'EX', 60 * 60 * 24 * 7);

    this.logger.info(
      { businessProfileId: profile.id, url: profile.websiteUrl },
      'Successfully dispatched business profiling job.'
    );

    return [true, profile];
  }

  async generateSummary(businessProfile: {
    name: string;
    businessOverview?: string | null;
    category?: string | null;
    idealCustomerProfile?: string[];
    productAndPricingSummary?: string | null;
    brandVoiceTone?: string | null;
  }): Promise<BusinessProfileSummary> {
    this.logger.debug(
      { businessProfileName: businessProfile.name },
      'Generating business profile summary'
    );

    const prompt = GENERATE_SUMMARY_PROMPT(businessProfile);

    const [ok, result] = await safe(
      generateObject({
        model: this.llms.google['gemini-2.5-flash-preview-05-20'],
        schema: BusinessProfileSummarySchema,
        prompt,
      })
    );

    if (!ok) {
      this.logger.error(
        {
          businessProfileName: businessProfile.name,
          error: result.message,
        },
        'Failed to generate business profile summary'
      );
      throw result;
    }

    this.logger.debug(
      { businessProfileName: businessProfile.name },
      'Successfully generated business profile summary'
    );

    return result.object;
  }
}
