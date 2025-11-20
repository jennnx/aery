import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
import { Field, FieldContent, FieldDescription, FieldLabel } from '@aery/ui/components/field';
import { ImageUploader } from '@aery/ui/components/image-uploader';
import { toast } from '@aery/ui/components/sonner';
import { processImageForUpload } from '@aery/ui/lib/image-processing';
import { useMutation } from 'convex/react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FileRejection } from 'react-dropzone';
import { z } from 'zod';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { useStorageUrl } from '@/hooks/use-storage-url';

const ACCEPTED_IMAGE_TYPES = {
  'image/png': ['.png'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/webp': ['.webp'],
} as const;

const MAX_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

const StorageIdSchema = z.custom<Id<'_storage'>>(value => typeof value === 'string');

export function SocialPreviewControls() {
  const quizId = useQuizDraftStore(s => s.quizId);
  const openGraphStorageId = useQuizDraftStore(s => s.draft?.C?.socialPreview?.ogImage?.storageId);
  const setSocialPreviewImage = useQuizDraftStore(s => s.setSocialPreviewImage);

  const generateUploadUrl = useMutation(api.uploads.generateUploadUrl);
  const deleteSocialPreviewImage = useMutation(api.quizzes.mutations.deleteSocialPreviewImage);

  const currentImageUrl = useStorageUrl(openGraphStorageId ?? null);

  const [isUploading, setIsUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const hasImage = useMemo(
    () => Boolean(previewUrl || currentImageUrl),
    [currentImageUrl, previewUrl]
  );

  useEffect(() => {
    if (!openGraphStorageId && previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
  }, [openGraphStorageId, previewUrl]);

  useEffect(
    () => () => {
      if (previewUrl?.startsWith('blob:')) {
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
          maxWidth: 1200,
          maxHeight: 630,
          targetSizeMB: 1.8,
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
        const parsed = z.object({ storageId: StorageIdSchema }).safeParse(json);
        if (!parsed.success) throw new Error('Upload succeeded but response format is invalid');

        const storageId = parsed.data.storageId;

        const objectUrl = URL.createObjectURL(uploadFile);
        setPreviewUrl(prev => {
          if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
          return objectUrl;
        });

        setSocialPreviewImage(storageId);
        toast.success('Open Graph image uploaded successfully!');
      } catch {
        toast.error('Upload failed. Please try again.');
      } finally {
        setIsUploading(false);
      }
    },
    [quizId, generateUploadUrl, setSocialPreviewImage]
  );

  const handleRejected = useCallback((rejections: FileRejection[]) => {
    if (rejections.length === 0) return;
    toast.error('Open Graph image must be PNG, JPG, or WebP under 2 MB.');
  }, []);

  const handleRemove = useCallback(async () => {
    if (!quizId || !openGraphStorageId) return;

    if (previewUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setSocialPreviewImage(null);

    try {
      await deleteSocialPreviewImage({ quizId, storageId: openGraphStorageId });
    } catch {
      // Best-effort cleanup; UI already cleared
    }

    toast.success('Open Graph image removed.');
  }, [quizId, openGraphStorageId, previewUrl, setSocialPreviewImage, deleteSocialPreviewImage]);

  const displayUrl = previewUrl ?? currentImageUrl;

  return (
    <Field>
      <FieldContent>
        <FieldLabel className="text-sm font-medium">Social sharing image</FieldLabel>
        <FieldDescription>
          This image appears on social previews when your quiz link is shared. Recommended size is
          1200×630.
        </FieldDescription>
      </FieldContent>
      <div className="max-w-[360px] my-2">
        <ImageUploader
          id="social-og-image"
          remoteUrl={displayUrl}
          previewUrl={previewUrl}
          onSelect={handleUpload}
          onRemove={hasImage ? handleRemove : undefined}
          disabled={isUploading}
          uploading={isUploading}
          accept={ACCEPTED_IMAGE_TYPES}
          maxSizeBytes={MAX_SIZE_BYTES}
          aspectRatioClassName="aspect-[1200/630]"
          helpText="PNG, JPG, or WebP · up to 2 MB"
          removeLabel={null}
          onRejected={handleRejected}
          errorFormatter={() => 'Open Graph image must be PNG, JPG, or WebP under 2 MB.'}
        />
      </div>
    </Field>
  );
}
