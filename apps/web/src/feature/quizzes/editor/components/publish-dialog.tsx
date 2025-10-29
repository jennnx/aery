import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/types';
import { Button } from '@aery/ui/components/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@aery/ui/components/dialog';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldTitle,
} from '@aery/ui/components/field';
import { Input } from '@aery/ui/components/input';
import { Label } from '@aery/ui/components/label';
import { RadioGroup, RadioGroupItem } from '@aery/ui/components/radio-group';
import { Separator } from '@aery/ui/components/separator';
import { toast } from '@aery/ui/components/sonner';
import { Switch } from '@aery/ui/components/switch';
import { useQuery } from 'convex/react';
import embedManifest from 'embed/manifest.json';
import { CheckCircle, Copy, Globe } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quizId: Id<'quizzes'>;
  slug: string | null;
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
  slug,
  isActive,
  isSubmitting,
  hasUnpublishedChanges,
  hasAnyRelease,
  onPublishChanges,
  onToggleOn,
  onDeactivate,
}: Props) {
  const [embedMode, setEmbedMode] = useState<'fill' | 'grow'>('fill');
  const [hostedPageEnabled, setHostedPageEnabled] = useState(true);

  const activeRelease = useQuery(api.quizzes.queries.getActiveReleaseInfo, { quizId });

  const runtimeUrl = useMemo(() => {
    const base = import.meta.env?.VITE_RUNTIME_URL;
    const resolvedBase =
      typeof base === 'string' && base.length > 0 ? base : 'http://localhost:5174';
    const s = slug ?? '';
    return `${resolvedBase.replace(/\/$/, '')}/q/${s}`;
  }, [slug]);

  const handleCopyUrl = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(runtimeUrl);
      toast.success('Link copied');
    } catch {
      toast.error('Failed to copy');
    }
  }, [runtimeUrl]);

  const embedCode = useMemo(() => {
    if (!slug) return '';

    // Map UI mode to embed loader mode
    const embedLoaderMode = embedMode === 'fill' ? 'fill' : 'inline';

    // CDN URL with content hash for cache-busting
    const cdnBase = import.meta.env?.VITE_EMBED_CDN_URL || 'https://cdn.tryaery.com';
    const scriptUrl = `${cdnBase}/embed/v1-${embedManifest.hash}.js`;

    // Default initial height for grow mode (avoids CLS before auto-height)
    const defaultHeight = 950;

    const containerAttrs =
      embedLoaderMode === 'inline'
        ? `data-aery-slug="${slug}"\n  data-aery-mode="${embedLoaderMode}"\n  data-aery-height="${defaultHeight}"
        `
        : // Fill: container owns height via viewport units
          `data-aery-slug="${slug}"\n  data-aery-mode="${embedLoaderMode}"\n  style="height:100vh"`;

    return `<div
  class="aery-embed"
  ${containerAttrs}
></div>
<script async src="${scriptUrl}"></script>`;
  }, [slug, embedMode]);

  const handleCopyEmbedCode = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(embedCode);
      toast.success('Copied to clipboard');
    } catch {
      toast.error('Failed to copy');
    }
  }, [embedCode]);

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

  const handleHostedPageToggle = useCallback(async (checked: boolean) => {
    // Placeholder for future hosted page on/off toggle
    setHostedPageEnabled(checked);
    toast.info('Hosted page toggle coming soon');
  }, []);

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
      : 'Quiz is not publicly accessible';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Publish & Share</DialogTitle>
        </DialogHeader>

        <div className="grid gap-6">
          {/* Live/Off Toggle Row */}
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
            <div className="flex items-center gap-3">
              {isActive && hasAnyRelease && hasUnpublishedChanges && (
                <Button
                  onClick={onPublishChanges}
                  disabled={isSubmitting}
                  variant="outline"
                  size="sm"
                  className="max-w-fit relative"
                  title={hasUnpublishedChanges ? 'You have unpublished changes' : undefined}
                >
                  {isSubmitting ? 'Publishing...' : 'Publish current changes'}
                  {hasUnpublishedChanges && (
                    <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-blue-500 ring-2 ring-background" />
                  )}
                </Button>
              )}
              <Switch
                checked={isActive}
                disabled={isSubmitting}
                onCheckedChange={handleAvailabilityToggle}
              />
            </div>
          </div>
          <Separator />
          {/* Share Section */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold">Share your live quiz</h3>

            {/* Option 1: Hosted Page */}
            <div className="space-y-3 rounded-lg border p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold">Use Aery's hosted webpage</div>
                  <div className="text-muted-foreground text-xs">
                    Share a direct link to your quiz
                  </div>
                </div>
                <Switch
                  checked={hostedPageEnabled}
                  onCheckedChange={handleHostedPageToggle}
                  disabled={!isActive}
                />
              </div>

              {hostedPageEnabled && (
                <div className="space-y-2 pt-2">
                  <Label htmlFor="quiz-url" className="text-xs">
                    Quiz URL
                  </Label>
                  <div className="flex items-center gap-2">
                    <Input id="quiz-url" readOnly={true} value={runtimeUrl} className="text-sm" />
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={handleCopyUrl}
                      aria-label="Copy link"
                      title="Copy link"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </div>

            <Separator />

            {/* Option 2: Embed Widget */}
            <div className="space-y-3 rounded-lg border p-4">
              <div>
                <div className="text-sm font-semibold">Embed on your site</div>
                <div className="text-muted-foreground text-xs">
                  Add the quiz to your website with an embed code
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <div>
                  <Label className="text-xs">Display mode</Label>
                  <RadioGroup
                    value={embedMode}
                    onValueChange={value => {
                      if (value === 'fill' || value === 'grow') {
                        setEmbedMode(value as 'fill' | 'grow');
                      }
                    }}
                    className="flex justify-between w-full mt-2"
                  >
                    <FieldLabel htmlFor="fill-embed">
                      <Field orientation="horizontal">
                        <FieldContent>
                          <FieldTitle className="font-semibold">Fill</FieldTitle>
                          <FieldDescription>
                            Fill the parent container and scroll once too large
                          </FieldDescription>
                        </FieldContent>
                        <RadioGroupItem value="fill" id="fill-embed" />
                      </Field>
                    </FieldLabel>
                    <FieldLabel htmlFor="grow-embed">
                      <Field orientation="horizontal">
                        <FieldContent>
                          <FieldTitle className="font-semibold">Grow</FieldTitle>
                          <FieldDescription>
                            Component expands the parent container to fit its content
                          </FieldDescription>
                        </FieldContent>
                        <RadioGroupItem value="grow" id="grow-embed" />
                      </Field>
                    </FieldLabel>
                  </RadioGroup>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs">Embed code</Label>
                  <div className="relative">
                    <div className="rounded-md bg-muted p-3 text-xs font-mono text-muted-foreground whitespace-pre-wrap break-all">
                      {embedCode || 'Quiz must have a slug to generate embed code'}
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={handleCopyEmbedCode}
                      className="absolute top-2 right-2"
                      aria-label="Copy embed code"
                      title="Copy embed code"
                      disabled={!embedCode || !isActive}
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                  </div>
                  <p className="text-muted-foreground text-xs">
                    Paste this code into your website's HTML or use a custom embed component
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
