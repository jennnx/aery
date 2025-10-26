import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/types';
import { Button } from '@aery/ui/components/button';
import { useQuery } from 'convex/react';
import { CheckCircle2, LoaderCircle, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { useAuthState } from '@/hooks/use-auth-state';
import { type BaseJob, type GlobalJob, useJobStore } from '@/store/jobs';

type ProfileJobNotificationProps = {
  job: NewBusinessProfileJob;
};
// Specific job type extending the base
export type NewBusinessProfileJob = BaseJob & {
  _type: 'NewBusinessProfileJob';
  convexJobId: Id<'_scheduled_functions'>;
};

// Type guard to check if a job is NewBusinessProfileJob (extensible for more types)
export function isNewBusinessProfileJob(job: GlobalJob): job is NewBusinessProfileJob {
  return job._type === 'NewBusinessProfileJob';
}

export function ProfileJobNotification({ job }: ProfileJobNotificationProps) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const { activeBusinessProfileId } = useAuthState();
  const navigate = useNavigate();
  const removeJob = useJobStore(state => state.removeJob);
  const getJob = useJobStore(state => state.getJob);
  const updateJob = useJobStore(state => state.updateJob);

  const jobStatus = useQuery(api.utils.scheduled_functions.getScheduledFunctionStatus, {
    scheduledFunctionId: job.convexJobId,
  });

  const uiJob = getJob(job._id);

  // Timer for elapsed time
  useEffect(() => {
    if (jobStatus !== 'inProgress') return;

    const interval = setInterval(() => {
      setElapsedSeconds(prev => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [jobStatus]);

  useEffect(() => {
    if (jobStatus === 'success') {
      if (!uiJob?._id) return;
      updateJob({ ...uiJob, isDismissable: true });
    }
  }, [jobStatus, uiJob, updateJob]);

  const handleDismiss = () => {
    removeJob(job._id);
    toast.dismiss(job._id);
  };

  const handleSeeProfile = () => {
    navigate(`/profiles/${activeBusinessProfileId}`);
  };

  // Format elapsed time
  const formatElapsed = (seconds: number) => {
    if (seconds < 60) return `${seconds}s`;
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  // In Progress: Compact view
  if (jobStatus === 'inProgress') {
    return (
      <div className="flex items-start gap-3 p-3">
        <LoaderCircle className="text-primary size-5 animate-spin flex-shrink-0" />
        <div className="flex-1 space-y-1">
          <p className="text-sm font-medium">
            Researching profile
            <span className="text-muted-foreground text-xs ml-2">
              ({formatElapsed(elapsedSeconds)})
            </span>
          </p>
          <p className="text-muted-foreground text-xs">90% of jobs finish within 2 minutes</p>
        </div>
      </div>
    );
  }

  // Completed: Expanded view with CTA
  if (jobStatus === 'success') {
    return (
      <div className="flex items-start gap-3 p-4">
        <div className="flex size-9 flex-shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-500">
          <CheckCircle2 className="size-5" />
        </div>
        <div className="flex-1 space-y-2">
          <div>
            <p className="text-sm font-medium">Profile ready!</p>
            <p className="text-muted-foreground text-xs">
              Your business profile has been created successfully
            </p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" onClick={handleSeeProfile}>
              See Profile
            </Button>
            <Button size="sm" variant="ghost" onClick={handleDismiss}>
              Dismiss
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Failed: Error view
  if (jobStatus === 'failed') {
    return (
      <div className="flex items-start gap-3 p-4">
        <div className="text-destructive flex size-9 flex-shrink-0 items-center justify-center rounded-full bg-destructive/10">
          <XCircle className="size-5" />
        </div>
        <div className="flex-1 space-y-2">
          <div>
            <p className="text-sm font-medium">Research failed</p>
            <p className="text-muted-foreground text-xs">
              Something went wrong while researching your profile
            </p>
          </div>
          <Button size="sm" variant="ghost" onClick={handleDismiss}>
            Dismiss
          </Button>
        </div>
      </div>
    );
  }

  return null;
}
