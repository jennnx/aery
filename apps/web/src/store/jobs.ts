import type { Id } from '@aery/backend/types';
import { create } from 'zustand';

// Base type that all jobs inherit from
export interface BaseJob {
  _id: string;
  _type: string;
}

// Specific job type extending the base
export type NewBusinessProfileJob = BaseJob & {
  _type: 'NewBusinessProfileJob';
  convexJobId: string;
  status: 'inProgress' | 'completed' | 'failed';
  profileId: Id<'businessProfiles'> | null;
};

// Union of all possible job types (extensible: add more with | OtherJobType)
export type GlobalJob = NewBusinessProfileJob;

// Type guard to check if a job is NewBusinessProfileJob (extensible for more types)
export function isNewBusinessProfileJob(job: GlobalJob): job is NewBusinessProfileJob {
  return job._type === 'NewBusinessProfileJob';
}

// Zustand store type
interface JobStoreState {
  jobs: Map<string, GlobalJob>;
}

interface JobStoreActions {
  addJob: (job: GlobalJob) => void;
  removeJob: (id: string) => void;
  updateJob: (job: GlobalJob) => void;
  getJob: (id: string) => GlobalJob | undefined;
}

type JobStore = JobStoreState & JobStoreActions;

const useJobStore = create<JobStore>((set, get) => ({
  jobs: new Map<string, GlobalJob>(),

  getJob: (id: string) => get().jobs.get(id),

  addJob: (job: GlobalJob) => {
    const newJobs = new Map(get().jobs);
    newJobs.set(job._id, job);
    set({ jobs: newJobs });
  },

  removeJob: id => {
    const newJobs = new Map(get().jobs);
    newJobs.delete(id);
    set({ jobs: newJobs });
  },

  updateJob: job => {
    const newJobs = new Map(get().jobs);
    newJobs.set(job._id, job);
    set({ jobs: newJobs });
  },
}));

export { useJobStore };
export default useJobStore;
