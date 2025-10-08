import { Button } from '@aery/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@aery/ui/components/dialog';
import { Input } from '@aery/ui/components/input';
import { Label } from '@aery/ui/components/label';
import { toast } from '@aery/ui/components/sonner';
import { Switch } from '@aery/ui/components/switch';
import { Copy } from 'lucide-react';
import { useCallback, useMemo } from 'react';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  slug: string | null;
  isActive: boolean;
  isSubmitting: boolean;
  onPublish: () => void | Promise<void>;
  onDeactivate: () => void | Promise<void>;
};

export default function PublishDialog({
  open,
  onOpenChange,
  slug,
  isActive,
  isSubmitting,
  onPublish,
  onDeactivate,
}: Props) {
  const runtimeUrl = useMemo(() => {
    const base = import.meta.env?.VITE_RUNTIME_URL as string | undefined;
    const resolvedBase =
      base && base.length > 0 ? base : 'http://localhost:5174';
    const s = slug ?? 'your-quiz-slug';
    return `${resolvedBase.replace(/\/$/, '')}/q/${s}`;
  }, [slug]);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(runtimeUrl);
      toast.success('Link copied');
    } catch {
      toast.error('Failed to copy');
    }
  }, [runtimeUrl]);

  const handleAvailabilityToggle = useCallback(
    async (checked: boolean) => {
      if (checked) {
        await onPublish();
      } else {
        await onDeactivate();
      }
    },
    [onDeactivate, onPublish]
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[525px]">
        <DialogHeader>
          <DialogTitle>{isActive ? 'Published' : 'Publish quiz'}</DialogTitle>
          <DialogDescription>
            Share your quiz link or toggle availability.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="quiz-url">Quiz URL</Label>
            <div className="flex items-center gap-2">
              <Input id="quiz-url" readOnly value={runtimeUrl} />
              <Button
                variant="secondary"
                onClick={handleCopy}
                aria-label="Copy link"
                title="Copy link"
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-md border p-3">
            <div>
              <div className="text-sm font-medium">Availability</div>
              <div className="text-muted-foreground text-xs">
                Turn your quiz {isActive ? 'off' : 'on'} for respondents
              </div>
            </div>
            <Switch
              checked={isActive}
              disabled={isSubmitting}
              onCheckedChange={handleAvailabilityToggle}
            />
          </div>
        </div>

        <DialogFooter>
          <div className="flex w-full items-center justify-between gap-2">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              Close
            </Button>
            <Button onClick={onPublish} disabled={isSubmitting}>
              {isActive ? 'Republish' : 'Publish'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
