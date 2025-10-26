import { create } from 'zustand';
import type { NewBusinessProfileJob } from '@/feature/jobs/components/profile-job-notification';

// Base type that all jobs inherit from
export interface BaseJob {
  _id: string;
  _type: string;
  isDismissable: boolean;
}

// Union of all possible job types (extensible: add more with | OtherJobType)
export type GlobalJob = NewBusinessProfileJob;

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
