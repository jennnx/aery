import { Button } from '@aery/ui/components/button';
import { ImageUploader } from '@aery/ui/components/image-uploader';
import { useCallback } from 'react';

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
  const handleSelect = useCallback(
    async (next: File) => {
      const url = URL.createObjectURL(next);
      onFileChange(next, url);
    },
    [onFileChange]
  );

  const handleRemove = useCallback(() => {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    onFileChange(null, null);
  }, [onFileChange, previewUrl]);

  return (
    <ImageUploader
      remoteUrl={previewUrl}
      onSelect={handleSelect}
      onRemove={file ? handleRemove : undefined}
      disabled={disabled}
      uploading={false}
      accept={{
        'image/png': ['.png'],
        'image/jpeg': ['.jpg', '.jpeg'],
        'image/webp': ['.webp'],
        'image/svg+xml': ['.svg'],
      }}
      helpText={null}
      removeLabel={file ? 'Remove' : null}
      multiple={false}
      maxSizeBytes={5 * 1024 * 1024}
    >
      {({
        getRootProps,
        getInputProps,
        openFileDialog,
        displayUrl,
        isDragActive,
      }) => (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="text-sm font-medium">Optional screenshot</div>
            <div className="text-muted-foreground text-xs">Paste or upload</div>
          </div>
          <div
            {...getRootProps({
              className:
                'flex items-center gap-3 rounded border border-dashed border-gray-200 px-3 py-2 transition hover:bg-gray-50 ' +
                (isDragActive ? 'border-primary bg-primary/5' : ''),
            })}
          >
            <input {...getInputProps()} />
            <div className="h-16 w-24 shrink-0 overflow-hidden rounded border bg-gray-50">
              {displayUrl ? (
                <img
                  src={displayUrl}
                  alt="Preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="text-muted-foreground flex h-full w-full items-center justify-center text-xs">
                  No image
                </div>
              )}
            </div>
            <div className="flex flex-1 items-center justify-end gap-2">
              <Button
                variant="outline"
                onClick={openFileDialog}
                disabled={disabled}
              >
                {isDragActive ? 'Release to add' : 'Upload'}
              </Button>
              {file ? (
                <Button variant="ghost" onClick={handleRemove}>
                  Remove
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </ImageUploader>
  );
}
