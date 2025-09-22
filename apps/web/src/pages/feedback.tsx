import { useCallback, useMemo, useRef, useState } from 'react';
import { Card, CardContent } from '@aery/ui/components/card';
import { Button } from '@aery/ui/components/button';
import { Textarea } from '@aery/ui/components/textarea';
import { useMutation } from 'convex/react';
import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
import { toast } from '@aery/ui/components/sonner';

type FeedbackType = 'bug' | 'feature' | 'other';

export default function FeedbackPage() {
  const [type, setType] = useState<FeedbackType>('bug');
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [screenshotPreviewUrl, setScreenshotPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const generateUploadUrl = useMutation(api.uploads.generateUploadUrl);
  const createFeedback = useMutation(api.feedback.create);

  const charCount = message.length;
  const maxChars = 1000;
  const disabled = isSending || uploading;

  const pillClass = useCallback(
    (active: boolean) =>
      `inline-flex items-center rounded-full border px-3 py-1 text-sm ${active ? 'bg-primary text-primary-foreground border-transparent' : 'border-input hover:bg-accent hover:text-accent-foreground'}`,
    []
  );

  const onPickFile = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const onFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] ?? null;
    if (!f) return;
    setScreenshotFile(f);
    // Preview
    const url = URL.createObjectURL(f);
    setScreenshotPreviewUrl(prev => {
      if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
      return url;
    });
  }, []);

  const handlePaste = useCallback((e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const item = Array.from(e.clipboardData.items).find(i => i.kind === 'file');
    if (!item) return;
    const f = item.getAsFile();
    if (!f) return;
    setScreenshotFile(f);
    const url = URL.createObjectURL(f);
    setScreenshotPreviewUrl(prev => {
      if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
      return url;
    });
  }, []);

  const doSubmit = useCallback(async () => {
    if (!message.trim()) return;
    setIsSending(true);
    let storageId: Id<'_storage'> | null = null;
    let uploadFailed = false;
    if (screenshotFile) {
      setUploading(true);
      try {
        const url = await generateUploadUrl({});
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': screenshotFile.type || 'application/octet-stream' },
          body: screenshotFile,
        });
        if (res.ok) {
          const json = (await res.json()) as { storageId?: string };
          storageId = (json.storageId as Id<'_storage'> | undefined) ?? null;
        } else {
          uploadFailed = true;
        }
      } catch {
        uploadFailed = true;
      } finally {
        setUploading(false);
      }
    }
    try {
      await createFeedback({
        type,
        message: message.trim().slice(0, maxChars),
        screenshotStorageId: storageId,
        screenshotUploadFailed: uploadFailed,
      });
      setIsDone(true);
    } catch (err) {
      toast.error('Failed to send feedback. Please try again.');
    } finally {
      setIsSending(false);
    }
  }, [createFeedback, generateUploadUrl, maxChars, message, screenshotFile, type]);

  const header = useMemo(() => (
    <div className="text-center">
      <div className="text-lg font-semibold">Tell us one thing that would make Aery better.</div>
      <div className="text-muted-foreground mt-1 text-sm">We read every comment within 24 hours.</div>
    </div>
  ), []);

  if (isDone) {
    return (
      <div className="grid min-h-[calc(100svh-0px)] place-items-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-6">
            <div className="text-center space-y-3">
              <div className="text-lg font-medium">Thanks — we read every comment within 24 hours.</div>
              <Button onClick={() => (window.location.href = '/')} className="w-full">Done</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="grid min-h-[calc(100svh-0px)] place-items-center p-4">
      <Card className="w-full max-w-md">
        <CardContent className="p-6 space-y-6">
          {header}
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              className={pillClass(type === 'bug')}
              onClick={() => setType('bug')}
            >
              Report a bug
            </button>
            <button
              type="button"
              className={pillClass(type === 'feature')}
              onClick={() => setType('feature')}
            >
              Request a feature
            </button>
            <button
              type="button"
              className={pillClass(type === 'other')}
              onClick={() => setType('other')}
            >
              Other
            </button>
          </div>

          <div className="space-y-2">
            <Textarea
              placeholder="What happened or what would improve this?"
              value={message}
              onChange={e => setMessage(e.target.value.slice(0, maxChars))}
              onPaste={handlePaste}
              rows={4}
            />
            <div className="text-xs text-muted-foreground text-right">{charCount}/{maxChars}</div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="text-sm font-medium">Optional screenshot</div>
              <div className="text-xs text-muted-foreground">Paste or upload</div>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-16 w-24 shrink-0 overflow-hidden rounded border bg-gray-50">
                {screenshotPreviewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={screenshotPreviewUrl} alt="Preview" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">No image</div>
                )}
              </div>
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  className="hidden"
                  onChange={onFileChange}
                />
                <Button variant="outline" onClick={onPickFile} disabled={disabled}>Upload</Button>
                {screenshotFile ? (
                  <Button
                    variant="ghost"
                    onClick={() => {
                      if (screenshotPreviewUrl && screenshotPreviewUrl.startsWith('blob:')) {
                        URL.revokeObjectURL(screenshotPreviewUrl);
                      }
                      setScreenshotPreviewUrl(null);
                      setScreenshotFile(null);
                    }}
                  >
                    Remove
                  </Button>
                ) : null}
              </div>
            </div>
          </div>

          <Button className="w-full" onClick={doSubmit} disabled={disabled || !message.trim()}>
            {uploading ? 'Uploading screenshot…' : isSending ? 'Sending…' : 'Send feedback'}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

