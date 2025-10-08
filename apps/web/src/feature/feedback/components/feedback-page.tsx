import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
import { Button } from '@aery/ui/components/button';
import { Card, CardContent } from '@aery/ui/components/card';
import { toast } from '@aery/ui/components/sonner';
import { processImageForUpload } from '@aery/ui/lib/image-processing';
import { useMutation } from 'convex/react';
import { useCallback, useState } from 'react';
import AutosizeTextarea from '@/feature/feedback/components/autosize-textarea';
import FeedbackHeader from '@/feature/feedback/components/feedback-header';
import FeedbackTypeToggle from '@/feature/feedback/components/feedback-type-toggle';
import ScreenshotUploader from '@/feature/feedback/components/screenshot-uploader';
import type { FeedbackType } from '@/feature/feedback/types';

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

  const generateUploadUrl = useMutation(api.uploads.generateUploadUrl);
  const createFeedback = useMutation(api.feedback.create);

  const charCount = message.length;
  const maxChars = 1000;
  const disabled = uploading; // Only disable while screenshot upload is actively processing

  const onFileChange = useCallback(
    (file: File | null, previewUrl: string | null) => {
      setScreenshotFile(file);
      setScreenshotPreviewUrl(prev => {
        if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
        return previewUrl;
      });
    },
    []
  );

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
        let uploadFile = screenshotFile;
        try {
          const processed = await processImageForUpload(screenshotFile, {
            preset: 'default',
            outputMimeType: 'image/jpeg',
          });
          uploadFile = processed.file;
        } catch {
          // fall back to original file if processing fails
          uploadFile = screenshotFile;
        }
        const url = await generateUploadUrl({});
        const res = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': uploadFile.type || 'application/octet-stream',
          },
          body: uploadFile,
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
          <FeedbackHeader />
          <FeedbackTypeToggle value={type} onChange={setType} />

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

          <ScreenshotUploader
            disabled={disabled}
            previewUrl={screenshotPreviewUrl}
            file={screenshotFile}
            onFileChange={onFileChange}
          />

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
