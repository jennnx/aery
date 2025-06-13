import type { Logger } from 'pino';
import { generateObject, generateText } from 'ai';
import type { LanguageModel } from 'ai';
import {
  AISanityCheckResponseSchema,
  type AISanityCheckResponse,
  type BusinessProfilingStrategy,
} from './business-profile.schemas';
import {
  AI_SANITY_CHECK_PROMPT,
  BUSINESS_RESEARCH_PROMPT,
} from './business-profile.prompts';

export class AIBusinessProfilingService {
  constructor(
    private model: LanguageModel,
    private logger: Logger
  ) {}

  private async sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async classifyEntityLegitimacy(url: string): Promise<AISanityCheckResponse> {
    const prompt = AI_SANITY_CHECK_PROMPT(url);

    this.logger.debug({ url }, 'Performing AI sanity check');

    try {
      const { object } = await generateObject({
        model: this.model,
        schema: AISanityCheckResponseSchema,
        prompt,
      });

      this.logger.info(
        { url, response: object },
        'AI sanity check completed successfully'
      );

      return object;
    } catch (error) {
      this.logger.error(
        { url, error: error instanceof Error ? error.message : String(error) },
        'AI sanity check failed'
      );
      throw error;
    }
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
        { url, reasoning: aiResponse.reasoning },
        'Aborting profiling - not a legitimate entity'
      );
      return 'ABORT';
    }

    // If legitimate entity and well-known, we can analyze without web research
    if (aiResponse.isLegitimateEntity && aiResponse.isWellKnown) {
      this.logger.info(
        { url, reasoning: aiResponse.reasoning },
        'Well-known entity detected - will analyze without web research'
      );
      return 'ANALYZE_WITHOUT_RESEARCH';
    }

    // If legitimate entity but not well-known, we need to research first
    if (aiResponse.isLegitimateEntity && !aiResponse.isWellKnown) {
      this.logger.info(
        { url, reasoning: aiResponse.reasoning },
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

    this.logger.info(
      { url, aiResponse, profilingStrategy },
      'Business entity classification completed'
    );

    return profilingStrategy;
  }

  /**
   * Performs comprehensive business research using AI research tools
   * Returns a detailed Markdown report about the business
   * This method is typically called when the profiling strategy is 'RESEARCH'
   */
  async performBusinessResearch(url: string): Promise<string> {
    this.logger.debug({ url }, 'Starting comprehensive business research');

    const prompt = BUSINESS_RESEARCH_PROMPT(url);

    try {
      const { text } = await generateText({
        model: this.model,
        prompt,
      });

      // Validate that we got a non-empty response
      if (!text || text.trim().length === 0) {
        throw new Error('Research returned empty response');
      }

      this.logger.info(
        {
          url,
          reportLength: text.length,
          reportPreview: `${text.substring(0, 200)}...`,
        },
        'Business research completed successfully'
      );

      return text;
    } catch (error) {
      this.logger.error(
        { url, error: error instanceof Error ? error.message : String(error) },
        'Business research failed'
      );
      throw error;
    }
  }
}
