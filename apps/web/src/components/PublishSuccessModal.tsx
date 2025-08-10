import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@aery/ui/components/dialog";
import { Button } from "@aery/ui/components/button";
import { useCallback } from "react";
import { toast } from "@aery/ui/components/sonner";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  version: number | null;
  releaseId: string | null;
  previewUrl?: string | null;
};

export default function PublishSuccessModal({
  open,
  onOpenChange,
  version,
  releaseId,
  previewUrl,
}: Props) {
  const handleCopyReleaseId = useCallback(async () => {
    if (!releaseId) return;
    try {
      await navigator.clipboard.writeText(releaseId);
      toast.success("Copied releaseId");
    } catch {
      // ignore
    }
  }, [releaseId]);

  const handleCopyLink = useCallback(async () => {
    if (!previewUrl) return;
    try {
      await navigator.clipboard.writeText(previewUrl);
      toast.success("Copied preview link");
    } catch {
      // ignore
    }
  }, [previewUrl]);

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
              <span className="text-sm text-muted-foreground">releaseId:</span>
              <code className="font-mono text-xs bg-muted/40 px-1 py-0.5 rounded">
                {releaseId}
              </code>
              <Button size="sm" variant="ghost" onClick={handleCopyReleaseId}>
                Copy
              </Button>
            </div>
          ) : null}
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">
              Preview your running quiz:
            </span>
            {previewUrl ? (
              <a
                href={previewUrl}
                target="_blank"
                rel="noreferrer"
                className="text-primary underline underline-offset-4"
              >
                Open preview
              </a>
            ) : (
              <span className="text-sm">Preview link coming soon</span>
            )}
          </div>
        </div>
        <DialogFooter>
          <div className="flex gap-2">
            {previewUrl ? (
              <Button variant="secondary" onClick={handleCopyLink}>
                Copy link
              </Button>
            ) : null}
            <Button onClick={() => onOpenChange(false)}>Close</Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
