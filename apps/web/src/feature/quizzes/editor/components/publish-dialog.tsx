import { Button } from '@aery/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@aery/ui/components/dialog';
import { Input } from '@aery/ui/components/input';
import { Label } from '@aery/ui/components/label';
import { toast } from '@aery/ui/components/sonner';
import { Switch } from '@aery/ui/components/switch';
import { CheckCircle, Copy, Globe } from 'lucide-react';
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
    const resolvedBase = base && base.length > 0 ? base : 'http://localhost:5174';
    const s = slug ?? '';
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
          <DialogDescription>Share your quiz link or toggle availability.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="quiz-url">Quiz URL</Label>
            <div className="flex items-center gap-2">
              <Input id="quiz-url" readOnly={true} value={runtimeUrl} />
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
              <div className="text-sm font-medium">{isActive ? 'Live' : 'Unpublished'}</div>
              <div>
                <div className="text-muted-foreground text-xs">
                  {isActive
                    ? 'Your quiz is active for all to see!'
                    : 'Turn your quiz on to the world!'}
                </div>
              </div>
            </div>
            <div className="flex justify-center items-center gap-2 ">
              {isActive ? (
                <CheckCircle className="h-4 w-4 text-green-500" />
              ) : (
                <Globe className="h-4 w-4" />
              )}
              <Switch
                checked={isActive}
                disabled={isSubmitting}
                onCheckedChange={handleAvailabilityToggle}
              />
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
