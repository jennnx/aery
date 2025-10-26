import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import type { GlobalJob } from '@/store/jobs';
import { useJobStore } from '@/store/jobs';
import { renderNotification } from './render-notification';

/**
 * Syncs the job store to Sonner toasts.
 * Renders in app.tsx to manage global job notifications.
 */
export function NotificationsContainer() {
  const jobs = useJobStore(state => state.jobs);
  const prevJobsRef = useRef<Map<string, GlobalJob>>(new Map());

  useEffect(() => {
    const prevJobs = prevJobsRef.current;
    const currentJobs = jobs;

    // Add or update jobs
    currentJobs.forEach((job, id) => {
      const prevJob = prevJobs.get(id);
      const hasChanged = !prevJob || JSON.stringify(prevJob) !== JSON.stringify(job);

      if (hasChanged) {
        // Determine if dismissible based on status
        const dismissible = job.status === 'completed' || job.status === 'failed';

        toast.custom(() => renderNotification(job), {
          id: job._id,
          toasterId: 'jobs',
          duration: Infinity,
          dismissible,
        });
      }
    });

    // Remove jobs that are no longer in the store
    prevJobs.forEach((_job, id) => {
      if (!currentJobs.has(id)) {
        toast.dismiss(id);
      }
    });

    // Update ref for next render
    prevJobsRef.current = new Map(currentJobs);
  }, [jobs]);

  return null;
}
