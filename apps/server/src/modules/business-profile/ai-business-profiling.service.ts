import { safe } from '$/core/safe';
import type { Logger } from 'pino';
import type { LLMService } from '$/core/types';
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
    private llm: LLMService,
    private logger: Logger
  ) {}

  private async sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async classifyEntityLegitimacy(url: string): Promise<AISanityCheckResponse> {
    const prompt = AI_SANITY_CHECK_PROMPT(url);
    const maxRetries = 2;
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      this.logger.debug({ url, attempt }, 'Performing AI sanity check');

      // Make the AI call safely
      const [llmOk, rawResponse] = await safe(this.llm.call(prompt));
      if (!llmOk) {
        lastError = rawResponse;
        this.logger.warn(
          { url, attempt, error: rawResponse.message },
          'AI call failed'
        );

        // If this isn't our last attempt, wait before retrying
        if (attempt < maxRetries) {
          const backoffMs = 2 ** attempt * 1000; // Exponential backoff: 1s, 2s
          this.logger.debug({ backoffMs }, 'Waiting before retry');
          await this.sleep(backoffMs);
        }
        continue;
      }

      // Parse the JSON response safely
      const [parseOk, jsonResponse] = safe(() => JSON.parse(rawResponse));
      if (!parseOk) {
        lastError = new Error(
          `Failed to parse AI response as JSON: ${jsonResponse.message}`
        );
        this.logger.warn(
          { url, attempt, error: lastError.message },
          'JSON parsing failed'
        );

        // If this isn't our last attempt, wait before retrying
        if (attempt < maxRetries) {
          const backoffMs = 2 ** attempt * 1000;
          this.logger.debug({ backoffMs }, 'Waiting before retry');
          await this.sleep(backoffMs);
        }
        continue;
      }

      // Validate the response against our schema
      const validationResult =
        AISanityCheckResponseSchema.safeParse(jsonResponse);
      if (!validationResult.success) {
        lastError = new Error(
          `AI response validation failed: ${validationResult.error.message}`
        );
        this.logger.warn(
          { url, attempt, error: lastError.message },
          'Schema validation failed'
        );

        // If this isn't our last attempt, wait before retrying
        if (attempt < maxRetries) {
          const backoffMs = 2 ** attempt * 1000;
          this.logger.debug({ backoffMs }, 'Waiting before retry');
          await this.sleep(backoffMs);
        }
        continue;
      }

      // Success!
      this.logger.info(
        { url, response: validationResult.data },
        'AI sanity check completed successfully'
      );

      return validationResult.data;
    }

    // If we get here, all retries failed
    this.logger.error(
      { url, maxRetries, error: lastError?.message },
      'AI sanity check failed after all retries'
    );

    throw lastError || new Error('AI sanity check failed after all retries');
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
    const maxRetries = 2;
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      this.logger.debug(
        { url, attempt },
        'Performing AI-powered business research'
      );

      // Make the research call safely
      const [researchOk, markdownReport] = await safe(
        this.llm.research(prompt)
      );
      if (!researchOk) {
        lastError = markdownReport;
        this.logger.warn(
          { url, attempt, error: markdownReport.message },
          'Business research failed'
        );

        // If this isn't our last attempt, wait before retrying
        if (attempt < maxRetries) {
          const backoffMs = 2 ** attempt * 1000; // Exponential backoff: 1s, 2s
          this.logger.debug({ backoffMs }, 'Waiting before retry');
          await this.sleep(backoffMs);
        }
        continue;
      }

      // Validate that we got a non-empty response
      if (
        !markdownReport ||
        typeof markdownReport !== 'string' ||
        markdownReport.trim().length === 0
      ) {
        lastError = new Error('Research returned empty or invalid response');
        this.logger.warn(
          { url, attempt, responseType: typeof markdownReport },
          'Invalid research response'
        );

        if (attempt < maxRetries) {
          const backoffMs = 2 ** attempt * 1000;
          this.logger.debug({ backoffMs }, 'Waiting before retry');
          await this.sleep(backoffMs);
        }
        continue;
      }

      // Success! We have a valid Markdown report
      this.logger.info(
        {
          url,
          reportLength: markdownReport.length,
          reportPreview: `${markdownReport.substring(0, 200)}...`,
        },
        'Business research completed successfully'
      );

      return markdownReport;
    }

    // If we get here, all retries failed
    this.logger.error(
      { url, maxRetries, error: lastError?.message },
      'Business research failed after all retries'
    );

    throw lastError || new Error('Business research failed after all retries');
  }
}
