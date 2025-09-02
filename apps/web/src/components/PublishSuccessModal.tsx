import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@aery/ui/components/dialog';
import { Button } from '@aery/ui/components/button';
import { useCallback } from 'react';
import { toast } from '@aery/ui/components/sonner';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  version: number | null;
  releaseId: string | null;
};

export default function PublishSuccessModal({
  open,
  onOpenChange,
  version,
  releaseId,
}: Props) {
  const handleCopyReleaseId = useCallback(async () => {
    if (!releaseId) return;
    try {
      await navigator.clipboard.writeText(releaseId);
      toast.success('Copied releaseId');
    } catch {
      // ignore
    }
  }, [releaseId]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Published!</DialogTitle>
          <DialogDescription>
            {version !== null ? (
              <span>
                Version <span className="font-medium">v{version}</span> is now
                active.
              </span>
            ) : null}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          {releaseId ? (
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground text-sm">releaseId:</span>
              <code className="bg-muted/40 rounded px-1 py-0.5 font-mono text-xs">
                {releaseId}
              </code>
              <Button size="sm" variant="ghost" onClick={handleCopyReleaseId}>
                Copy
              </Button>
            </div>
          ) : null}
        </div>
        <DialogFooter>
          <div className="flex gap-2">
            <Button onClick={() => onOpenChange(false)}>Close</Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
