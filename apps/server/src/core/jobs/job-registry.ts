import ProfileBusinessJob from '$/modules/business-profile/jobs/profile-business.job';
import LogJob from '$/modules/health/jobs/log.job';
import type { Job } from './job';
import type { AppBindings } from '../app/types';

// IMPORTANT: When creating a new job, you MUST add it to this array
// This ensures the job is included in the production bundle
export const jobClasses: Array<new (bindings: AppBindings) => Job<unknown>> = [
  LogJob,
  ProfileBusinessJob,
];
