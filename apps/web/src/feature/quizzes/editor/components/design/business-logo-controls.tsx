import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from '@aery/ui/components/field';
import { ImageUploader } from '@aery/ui/components/image-uploader';
import { toast } from '@aery/ui/components/sonner';
import { Switch } from '@aery/ui/components/switch';
import { processImageForUpload } from '@aery/ui/lib/image-processing';
import { useMutation } from 'convex/react';
import { useCallback, useEffect, useState } from 'react';
import type { FileRejection } from 'react-dropzone';
import { z } from 'zod';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { useStorageUrl } from '@/hooks/use-storage-url';
import { DesignSelect } from '../ui/design-select';

const ACCEPTED_IMAGE_TYPES = {
  'image/png': ['.png'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/webp': ['.webp'],
} as const;

const MAX_SIZE_BYTES = 1 * 1024 * 1024; // 1 MB

export function BusinessLogoControls() {
  const draft = useQuizDraftStore(s => s.draft);
  const quizId = useQuizDraftStore(s => s.quizId);
  const setBusinessLogoEnabled = useQuizDraftStore(s => s.setBusinessLogoEnabled);
  const setBusinessLogoPlacement = useQuizDraftStore(s => s.setBusinessLogoPlacement);
  const setBusinessLogoImage = useQuizDraftStore(s => s.setBusinessLogoImage);

  const generateUploadUrl = useMutation(api.uploads.generateUploadUrl);
  const deleteBusinessLogoImage = useMutation(api.quizzes.mutations.deleteBusinessLogoImage);

  const config = draft?.C?.businessLogo ?? { enabled: false, placement: 'top-left' as const };
  const { enabled, placement, imageStorageId } = config;

  const currentLogoUrl = useStorageUrl(imageStorageId ?? null);

  const [isUploading, setIsUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // Clean up preview when image is removed
  useEffect(() => {
    if (!imageStorageId && previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
  }, [imageStorageId, previewUrl]);

  // Clean up on unmount
  useEffect(
    () => () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    },
    [previewUrl]
  );

  const handleUpload = useCallback(
    async (file: File) => {
      if (!quizId) return;
      setIsUploading(true);
      try {
        const processed = await processImageForUpload(file, {
          preset: 'logo',
          outputMimeType: 'image/webp',
          convertToOutputType: true,
        });

        const uploadFile = processed.file ?? file;
        const url = await generateUploadUrl({});
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': uploadFile.type || 'application/octet-stream' },
          body: uploadFile,
        });

        if (!res.ok) throw new Error(`Upload failed (${res.status})`);

        const json = await res.json();
        const parsed = z.object({ storageId: z.string() }).safeParse(json);
        if (!parsed.success) throw new Error('Upload succeeded but response format is invalid');

        const storageId = parsed.data.storageId as Id<'_storage'>;

        const objectUrl = URL.createObjectURL(uploadFile);
        setPreviewUrl(prev => {
          if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
          return objectUrl;
        });

        setBusinessLogoImage(storageId);
        toast.success('Business logo uploaded successfully!');
      } catch {
        toast.error('Upload failed. Please try again.');
      } finally {
        setIsUploading(false);
      }
    },
    [quizId, generateUploadUrl, setBusinessLogoImage]
  );

  const handleRejected = useCallback((rejections: FileRejection[]) => {
    if (rejections.length === 0) return;
    toast.error('Business logo must be PNG, JPG, or WebP under 1 MB.');
  }, []);

  const handleRemove = useCallback(async () => {
    if (!quizId || !imageStorageId) return;

    // Optimistically clear from UI
    if (previewUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setBusinessLogoImage(null);

    // Best-effort cleanup of storage blob in background
    try {
      await deleteBusinessLogoImage({ quizId, storageId: imageStorageId });
    } catch {
      // Already cleared from UI, storage cleanup is best-effort
    }

    toast.success('Business logo removed.');
  }, [quizId, imageStorageId, previewUrl, setBusinessLogoImage, deleteBusinessLogoImage]);

  const displayUrl = previewUrl ?? currentLogoUrl;

  return (
    <FieldGroup>
      <Field orientation="horizontal">
        <FieldContent>
          <FieldLabel className="text-sm font-medium">Display your business logo</FieldLabel>
          <FieldDescription>Show your company logo in the quiz</FieldDescription>
        </FieldContent>
        <Switch checked={enabled} onCheckedChange={setBusinessLogoEnabled} />
      </Field>

      {enabled && (
        <>
          <DesignSelect
            label="Logo Placement"
            value={placement}
            placeholder={placement === 'top-left' ? 'Top Left' : 'Top Right'}
            options={[
              { value: 'top-left', label: 'Top Left' },
              { value: 'top-right', label: 'Top Right' },
            ]}
            onValueChange={(val: string) =>
              setBusinessLogoPlacement(val as 'top-left' | 'top-right')
            }
          />

          <Field>
            <FieldContent>
              <FieldLabel className="text-sm font-medium">Upload Logo</FieldLabel>
              <FieldDescription>PNG, JPG, or WebP · up to 1 MB</FieldDescription>
            </FieldContent>
            <div className="max-w-[250px] my-2 ">
              <ImageUploader
                id="business-logo"
                remoteUrl={displayUrl}
                previewUrl={previewUrl}
                onSelect={handleUpload}
                onRemove={displayUrl ? handleRemove : undefined}
                disabled={isUploading}
                uploading={isUploading}
                accept={ACCEPTED_IMAGE_TYPES}
                maxSizeBytes={MAX_SIZE_BYTES}
                aspectRatioClassName="aspect-square"
                helpText="PNG, JPG, or WebP · up to 1 MB"
                removeLabel={null}
                onRejected={handleRejected}
                errorFormatter={() => 'Business logo must be PNG, JPG, or WebP under 1 MB.'}
              />
            </div>
          </Field>
        </>
      )}
    </FieldGroup>
  );
}
