import { Button } from '@aery/ui/components/button';
import { CheckCircle2, LoaderCircle, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import type { NewBusinessProfileJob } from '@/store/jobs';
import { useJobStore } from '@/store/jobs';

type ProfileJobNotificationProps = {
  job: NewBusinessProfileJob;
};

export function ProfileJobNotification({ job }: ProfileJobNotificationProps) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const navigate = useNavigate();
  const removeJob = useJobStore(state => state.removeJob);

  // Timer for elapsed time
  useEffect(() => {
    if (job.status !== 'inProgress') return;

    const interval = setInterval(() => {
      setElapsedSeconds(prev => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [job.status]);

  const handleSeeProfile = () => {
    if (job.profileId) {
      navigate(`/profiles/${job.profileId}`);
      toast.dismiss(job._id);
      removeJob(job._id);
    }
  };

  const handleDismiss = () => {
    toast.dismiss(job._id);
    removeJob(job._id);
  };

  // Format elapsed time
  const formatElapsed = (seconds: number) => {
    if (seconds < 60) return `${seconds}s`;
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  // In Progress: Compact view
  if (job.status === 'inProgress') {
    return (
      <div className="flex items-start gap-3 p-3">
        <LoaderCircle className="text-primary size-5 animate-spin flex-shrink-0" />
        <div className="flex-1 space-y-1">
          <p className="text-sm font-medium">Researching profile...</p>
          <p className="text-muted-foreground text-xs">
            {formatElapsed(elapsedSeconds)} elapsed • 90% of jobs finish within 2 minutes
          </p>
          <p className="text-muted-foreground text-xs">
            Feel free to navigate away — we'll notify you when it's done
          </p>
        </div>
      </div>
    );
  }

  // Completed: Expanded view with CTA
  if (job.status === 'completed') {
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
  if (job.status === 'failed') {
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
