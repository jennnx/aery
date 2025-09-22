import { useCallback, useMemo, useRef, useState } from 'react';
import { Card, CardContent } from '@aery/ui/components/card';
import { Button } from '@aery/ui/components/button';
import { useMutation } from 'convex/react';
import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
import { toast } from '@aery/ui/components/sonner';

type FeedbackType = 'bug' | 'feature' | 'other';

function AutosizeTextarea(props: {
  value: string;
  onChange: (next: string) => void;
  onPaste?: (e: React.ClipboardEvent<HTMLTextAreaElement>) => void;
  placeholder?: string;
  minRows?: number;
  maxRows?: number;
}) {
  const {
    value,
    onChange,
    onPaste,
    placeholder,
    minRows = 3,
    maxRows = 10,
  } = props;
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [rows, setRows] = useState(minRows);

  const recalc = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.rows = minRows;
    const lineHeight = parseInt(getComputedStyle(el).lineHeight || '20', 10);
    const nextRows = Math.min(
      maxRows,
      Math.max(minRows, Math.ceil(el.scrollHeight / lineHeight))
    );
    setRows(nextRows);
  }, [maxRows, minRows]);

  return (
    <textarea
      ref={textareaRef}
      className="border-input placeholder:text-muted-foreground focus-visible:ring-ring flex w-full rounded-md border bg-transparent px-3 py-2 text-base shadow-sm focus-visible:ring-1 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
      rows={rows}
      placeholder={placeholder}
      value={value}
      onPaste={onPaste}
      onChange={e => {
        onChange(e.target.value);
        requestAnimationFrame(recalc);
      }}
      onInput={recalc}
    />
  );
}

export default function FeedbackPage() {
  const [type, setType] = useState<FeedbackType>('bug');
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [screenshotPreviewUrl, setScreenshotPreviewUrl] = useState<
    string | null
  >(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const generateUploadUrl = useMutation(api.uploads.generateUploadUrl);
  const createFeedback = useMutation(api.feedback.create);

  const charCount = message.length;
  const maxChars = 1000;
  const disabled = uploading; // Only disable while screenshot upload is actively processing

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

  const handlePaste = useCallback(
    (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
      const item = Array.from(e.clipboardData.items).find(
        i => i.kind === 'file'
      );
      if (!item) return;
      const f = item.getAsFile();
      if (!f) return;
      setScreenshotFile(f);
      const url = URL.createObjectURL(f);
      setScreenshotPreviewUrl(prev => {
        if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
        return url;
      });
    },
    []
  );

  const doSubmit = useCallback(async () => {
    if (isSending) return; // prevent double submit without disabling CTA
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
          headers: {
            'Content-Type': screenshotFile.type || 'application/octet-stream',
          },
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
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (_err) {
      toast.error('Failed to send feedback. Please try again.');
    } finally {
      setIsSending(false);
    }
  }, [
    createFeedback,
    generateUploadUrl,
    isSending,
    maxChars,
    message,
    screenshotFile,
    type,
  ]);

  const header = useMemo(
    () => (
      <div className="text-center">
        <div className="text-lg font-semibold">
          Tell us one thing that would make Aery better.
        </div>
        <div className="text-muted-foreground mt-1 text-sm">
          We read every comment within 24 hours.
        </div>
      </div>
    ),
    []
  );

  if (isDone) {
    return (
      <div className="grid min-h-[calc(100svh-0px)] place-items-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-6">
            <div className="space-y-3 text-center">
              <div className="text-lg font-medium">
                Thanks — we read every comment within 24 hours.
              </div>
              <Button
                onClick={() => (window.location.href = '/')}
                className="w-full"
              >
                Done
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="grid min-h-[calc(100svh-0px)] place-items-center p-4">
      <Card className="w-full max-w-md">
        <CardContent className="space-y-6 p-6">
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
            <AutosizeTextarea
              placeholder="What happened or what would improve this?"
              value={message}
              onChange={v => setMessage(v.slice(0, maxChars))}
              onPaste={handlePaste}
              minRows={3}
              maxRows={10}
            />
            <div className="text-muted-foreground text-right text-xs">
              {charCount}/{maxChars}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="text-sm font-medium">Optional screenshot</div>
              <div className="text-muted-foreground text-xs">
                Paste or upload
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-16 w-24 shrink-0 overflow-hidden rounded border bg-gray-50">
                {screenshotPreviewUrl ? (
                  <img
                    src={screenshotPreviewUrl}
                    alt="Preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="text-muted-foreground flex h-full w-full items-center justify-center text-xs">
                    No image
                  </div>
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
                <Button
                  variant="outline"
                  onClick={onPickFile}
                  disabled={disabled}
                >
                  Upload
                </Button>
                {screenshotFile ? (
                  <Button
                    variant="ghost"
                    onClick={() => {
                      if (
                        screenshotPreviewUrl &&
                        screenshotPreviewUrl.startsWith('blob:')
                      ) {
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

          <Button
            className="w-full"
            onClick={doSubmit}
            disabled={disabled || !message.trim()}
          >
            {uploading
              ? 'Uploading screenshot…'
              : isSending
                ? 'Sending…'
                : 'Send feedback'}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
