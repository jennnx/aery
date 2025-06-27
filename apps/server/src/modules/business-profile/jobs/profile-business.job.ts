import { Job, type JobPayload } from '$/core/jobs/job';
import type { LLMs } from '$/core/services/llms';
import type { Logger } from '$/core/infrastructure/logger';
import type { Redis } from '$/core/services/redis';
import { retry } from '$/core/infrastructure/retry';
import { safe } from '$/core/infrastructure/safe';
import type { AppBindings } from '$/core/app/types';
import type { BusinessProfile, PrismaClient } from '$/generated/prisma/client';
import type { PerplexityService } from '$/services/perplexity.service';
import type { Job as BullJob } from 'bullmq';
import { AIBusinessProfilingService } from '../ai-business-profiling.service';
import { BusinessProfileService } from '../business-profile.service';

export type ProfileBusinessPayload = {
  url: string;
  businessProfileId: BusinessProfile['id'];
};

export default class ProfileBusinessJob extends Job<ProfileBusinessPayload> {
  private readonly logger: Logger;
  private readonly llms: LLMs;
  private readonly perplexity: PerplexityService;
  private readonly prisma: PrismaClient;
  private readonly redis: Redis;

  constructor(bindings: AppBindings) {
    super('profile-business', bindings);

    // Destructure the dependencies we need from bindings
    this.logger = bindings.logger;
    this.llms = bindings.llms;
    this.perplexity = bindings.perplexity;
    this.prisma = bindings.prisma;
    this.redis = bindings.redis;
  }

  async handle(
    job: BullJob<JobPayload<ProfileBusinessPayload>>
  ): Promise<void> {
    const { url, businessProfileId } = job.data.payload;

    // 5% – Job picked up
    await job.updateProgress(5);

    this.logger.info(
      { url, businessProfileId },
      'Starting business profile job'
    );

    const aiProfilingService = new AIBusinessProfilingService(
      this.logger,
      this.llms,
      this.perplexity,
      this.prisma,
      this.redis
    );

    const [strategyOk, profilingStrategy] = await safe(
      aiProfilingService.classifyBusinessEntity(url)
    );

    // 25% – Finished entity classification
    await job.updateProgress(25);

    if (!strategyOk) {
      this.logger.error(
        { error: profilingStrategy, businessProfileId, url },
        'Failed to classify business entity. Aborting job.'
      );
      // We could re-throw the error to let BullMQ handle the retry
      return;
    }

    // TODO: If a run aborts, we need to display to the user that something went wrong.
    if (profilingStrategy === 'ABORT') {
      this.logger.warn(
        { businessProfileId, url },
        'Profiling aborted based on AI classification. Marking as failed.'
      );
      // Optionally update the profile to reflect the aborted status
      return;
    }

    let researchReport: string | undefined;
    if (profilingStrategy === 'RESEARCH') {
      const [researchOk, report] = await safe(
        retry(
          () =>
            aiProfilingService.performBusinessResearch(url, this.perplexity),
          {
            retries: 1,
            delayMs: 1000,
            logger: this.logger,
          }
        )
      );
      if (!researchOk) {
        this.logger.error(
          { error: report, businessProfileId, url },
          'Business research failed. Aborting job.'
        );
        return;
      }
      researchReport = report;
    }

    // 50% – Finished (optional) research
    await job.updateProgress(60);

    const [translateOk, businessProfileData] = await safe(
      aiProfilingService.translateToBusinessProfileData(
        url,
        profilingStrategy,
        researchReport
      )
    );

    // 75% – Finished translating research to structured data
    await job.updateProgress(85);

    if (!translateOk) {
      this.logger.error(
        { error: businessProfileData, businessProfileId, url },
        'Failed to translate research to business profile data. Aborting job.'
      );
      return;
    }

    const businessProfileService = new BusinessProfileService(
      this.prisma,
      this.logger,
      this.redis
    );

    const [updateOk, result] = await safe(
      businessProfileService.unsafe_updateWithoutUserIdCheck(
        businessProfileId,
        {
          ...businessProfileData,
          isProfilingComplete: true,
        }
      )
    );

    if (!updateOk) {
      this.logger.error(
        { error: result, businessProfileId },
        'Failed to update business profile in database.'
      );
      // This is a critical failure, we should definitely retry.
      throw result;
    }

    if (!result) {
      const error = new Error('Database update returned null result');
      this.logger.error(
        { error, businessProfileId },
        'Failed to update business profile - null result returned.'
      );
      throw error;
    }

    this.logger.info(
      { businessProfileId: result.id },
      'Successfully profiled and updated business profile.'
    );

    // 90% – Generate summary
    await job.updateProgress(90);

    const [summaryOk, summary] = await safe(
      aiProfilingService.generateSummary({
        name: result.name,
        businessOverview: result.businessOverview,
        category: result.category,
        idealCustomerProfile: result.idealCustomerProfile,
        productAndPricingSummary: result.productAndPricingSummary,
        brandVoiceTone: result.brandVoiceTone,
      })
    );

    if (!summaryOk) {
      this.logger.error(
        { error: summary, businessProfileId },
        'Failed to generate business profile summary.'
      );
      // Don't fail the whole job if summary generation fails
      // The profile data is already saved successfully
    } else {
      // Update the profile with the generated summary
      const [summaryUpdateOk] = await safe(
        businessProfileService.unsafe_updateWithoutUserIdCheck(
          businessProfileId,
          { summary }
        )
      );

      if (!summaryUpdateOk) {
        this.logger.error(
          { businessProfileId },
          'Failed to save generated summary to database.'
        );
        // Don't fail the job, the summary can be regenerated later
      } else {
        this.logger.info(
          { businessProfileId },
          'Successfully generated and saved business profile summary.'
        );
      }
    }

    // 100% – All done
    await job.updateProgress(100);
  }
}
