import { Button } from '@aery/ui/components/button';
import { useCallback, useRef } from 'react';

type ScreenshotUploaderProps = {
  disabled: boolean;
  previewUrl: string | null;
  file: File | null;
  onFileChange: (file: File | null, previewUrl: string | null) => void;
};

export default function ScreenshotUploader({
  disabled,
  previewUrl,
  file,
  onFileChange,
}: ScreenshotUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const onPickFile = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const onChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0] ?? null;
      if (!f) return;
      const url = URL.createObjectURL(f);
      onFileChange(f, url);
    },
    [onFileChange]
  );

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="text-sm font-medium">Optional screenshot</div>
        <div className="text-muted-foreground text-xs">Paste or upload</div>
      </div>
      <div className="flex items-center gap-3">
        <div className="h-16 w-24 shrink-0 overflow-hidden rounded border bg-gray-50">
          {previewUrl ? (
            <img
              src={previewUrl}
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
            onChange={onChange}
          />
          <Button variant="outline" onClick={onPickFile} disabled={disabled}>
            Upload
          </Button>
          {file ? (
            <Button
              variant="ghost"
              onClick={() => {
                if (previewUrl && previewUrl.startsWith('blob:')) {
                  URL.revokeObjectURL(previewUrl);
                }
                onFileChange(null, null);
              }}
            >
              Remove
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
