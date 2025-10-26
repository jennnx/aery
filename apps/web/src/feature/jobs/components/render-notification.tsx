import type { ReactElement } from 'react';
import type { GlobalJob } from '@/store/jobs';
import { isNewBusinessProfileJob } from '@/store/jobs';
import { ProfileJobNotification } from './profile-job-notification';

/**
 * Renders the appropriate notification component based on job type.
 * Throws error for unknown job types (exhaustiveness check).
 */
export function renderNotification(job: GlobalJob): ReactElement {
  if (isNewBusinessProfileJob(job)) {
    return <ProfileJobNotification job={job} />;
  }

  // Exhaustiveness check - TypeScript will error here when new job types are added
  // This is intentional - forces us to handle all job types at compile time
  const _exhaustive: never = job;
  throw new Error('[renderNotification] Unhandled job type encountered');
}
