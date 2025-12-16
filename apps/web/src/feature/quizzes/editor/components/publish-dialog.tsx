import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/types';
import { Button } from '@aery/ui/components/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@aery/ui/components/dialog';
import { Switch } from '@aery/ui/components/switch';
import { useQuery } from 'convex/react';
import { CheckCircle, Globe, Share2 } from 'lucide-react';
import { useCallback } from 'react';
import { useEditorStore } from '@/feature/quizzes/editor/hooks/use-editor-store';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quizId: Id<'quizzes'>;
  isActive: boolean;
  isSubmitting: boolean;
  hasUnpublishedChanges: boolean;
  hasAnyRelease: boolean;
  onPublishChanges: () => void | Promise<void>;
  onToggleOn: () => void | Promise<void>;
  onDeactivate: () => void | Promise<void>;
};

export default function PublishDialog({
  open,
  onOpenChange,
  quizId,
  isActive,
  isSubmitting,
  hasUnpublishedChanges,
  hasAnyRelease,
  onPublishChanges,
  onToggleOn,
  onDeactivate,
}: Props) {
  const activeRelease = useQuery(api.quizzes.queries.getActiveReleaseInfo, { quizId });
  const setActiveTab = useEditorStore(s => s.setActiveTab);

  const handleAvailabilityToggle = useCallback(
    async (checked: boolean) => {
      if (checked) {
        await onToggleOn();
      } else {
        await onDeactivate();
      }
    },
    [onDeactivate, onToggleOn]
  );

  const handleGoToShare = useCallback(() => {
    setActiveTab('share');
    onOpenChange(false);
  }, [setActiveTab, onOpenChange]);

  const publishedDate = activeRelease?.publishedAt
    ? new Date(activeRelease.publishedAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : null;

  const publishedText =
    activeRelease && publishedDate
      ? `Published v${activeRelease.version} on ${publishedDate}`
      : 'Not yet published';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>Publish</DialogTitle>
        </DialogHeader>

        <div className="grid gap-4">
          {/* Status Row */}
          <div className="flex items-center justify-between rounded-lg border p-4">
            <div className="flex items-center gap-3">
              {isActive ? (
                <CheckCircle className="h-5 w-5 text-green-500" />
              ) : (
                <Globe className="h-5 w-5 text-muted-foreground" />
              )}
              <div>
                <div className="text-sm font-medium">{isActive ? 'Live' : 'Offline'}</div>
                <div className="text-muted-foreground text-xs">{publishedText}</div>
              </div>
            </div>
            <Switch
              checked={isActive}
              disabled={isSubmitting}
              onCheckedChange={handleAvailabilityToggle}
            />
          </div>

          {/* Publish Changes Button */}
          {hasUnpublishedChanges && hasAnyRelease && (
            <Button onClick={onPublishChanges} disabled={isSubmitting} className="w-full">
              {isSubmitting ? 'Publishing...' : 'Publish changes'}
            </Button>
          )}

          {/* First Publish Button */}
          {!hasAnyRelease && (
            <Button onClick={onPublishChanges} disabled={isSubmitting} className="w-full">
              {isSubmitting ? 'Publishing...' : 'Publish'}
            </Button>
          )}

          {/* Link to Share Tab */}
          <Button variant="ghost" className="w-full gap-2" onClick={handleGoToShare}>
            <Share2 className="h-4 w-4" />
            Manage share options
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
