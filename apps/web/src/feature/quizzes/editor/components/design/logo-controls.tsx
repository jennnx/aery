import { useCallback, useEffect, useState } from 'react';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { useMutation } from 'convex/react';
import { api } from '@aery/backend/_generated/api';
import type { QuizDraftPayload, QuizTheme } from '@aery/types';
import { DEFAULT_QUIZ_THEME } from '@aery/types';
import type { Id } from '@aery/backend/_generated/dataModel';
import { useStorageUrl } from '@/hooks/use-storage-url';
import { toast } from '@aery/ui/components/sonner';
import { ImageUploader } from '@aery/ui/components/image-uploader';
import { processImageForUpload } from '@aery/ui/lib/image-processing';
import type { FileRejection } from 'react-dropzone';

const ACCEPTED_IMAGE_TYPES = {
  'image/png': ['.png'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/webp': ['.webp'],
  'image/svg+xml': ['.svg'],
} as const;

const MAX_SIZE_BYTES = 2 * 1024 * 1024;

export function LogoControls() {
  const draft = useQuizDraftStore(s => s.draft);
  const quizId = useQuizDraftStore(s => s.quizId);
  const setStatePatch = useQuizDraftStore(s => s.setStatePatch);

  const generateUploadUrl = useMutation(api.uploads.generateUploadUrl);
  const setQuizLogo = useMutation(api.quizzes.mutations.setQuizLogo);
  const clearQuizLogo = useMutation(api.quizzes.mutations.clearQuizLogo);
  const currentStorageId = draft?.C?.logoStorageId;

  const currentLogoUrl = useStorageUrl(currentStorageId);

  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleUpload = useCallback(
    async (file: File) => {
      if (!quizId) return;
      if (file.size > MAX_SIZE_BYTES) {
        setError('Logo must be under 2 MB.');
        toast.error('Logo must be under 2 MB.');
        return;
      }
      setIsUploading(true);
      setError(null);
      try {
        const isVector = file.type === 'image/svg+xml';
        const processed = isVector
          ? { file }
          : await processImageForUpload(file, {
              preset: 'logo',
              outputMimeType:
                file.type === 'image/png' || file.type === 'image/webp'
                  ? (file.type as 'image/png' | 'image/webp')
                  : 'image/jpeg',
              convertToOutputType: file.type !== 'image/png',
            });

        const uploadFile = processed.file ?? file;

        const url = await generateUploadUrl({});
        const res = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': uploadFile.type || 'application/octet-stream',
          },
          body: uploadFile,
        });
        if (!res.ok) {
          throw new Error(`Upload failed (${res.status})`);
        }
        const json = (await res.json()) as { storageId?: string };
        const storageId = json.storageId as Id<'_storage'> | undefined;
        if (!storageId) {
          throw new Error('Upload succeeded but no storageId returned');
        }

        await setQuizLogo({ quizId, storageId });

        const objectUrl = URL.createObjectURL(uploadFile);
        setPreviewUrl(prev => {
          if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
          return objectUrl;
        });
        const theme: QuizTheme = draft?.C?.theme ?? DEFAULT_QUIZ_THEME;
        const nextC: QuizDraftPayload['C'] = {
          ...(draft?.C ?? { theme }),
          theme,
          logoStorageId: storageId,
        };
        setStatePatch({ C: nextC });
        toast.success('Logo uploaded successfully!');
      } catch {
        setError('Upload failed. Please try again.');
        toast.error('Upload failed. Please try again.');
      } finally {
        setIsUploading(false);
      }
    },
    [
      draft?.C,
      generateUploadUrl,
      quizId,
      setQuizLogo,
      setStatePatch,
      setPreviewUrl,
    ]
  );

  const handleRejected = useCallback((rejections: FileRejection[]) => {
    if (rejections.length === 0) return;
    setError('Logo must be PNG, JPG, WebP, or SVG under 2 MB.');
    toast.error('Logo must be PNG, JPG, WebP, or SVG under 2 MB.');
  }, []);

  const handleRemove = useCallback(async () => {
    if (!quizId) return;
    try {
      await clearQuizLogo({ quizId });
      const theme: QuizTheme = draft?.C?.theme ?? DEFAULT_QUIZ_THEME;
      const nextC: QuizDraftPayload['C'] = {
        ...(draft?.C ?? { theme }),
        theme,
      };
      delete nextC.logoStorageId;
      setStatePatch({ C: nextC });
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
      setPreviewUrl(null);
      toast.success('Logo removed.');
    } catch {
      toast.error('Failed to remove logo.');
    }
  }, [quizId, draft?.C, clearQuizLogo, setStatePatch, previewUrl]);

  const displayUrl = previewUrl ?? currentLogoUrl;

  return (
    <div className="space-y-3">
      <div className="max-w-xs">
        <ImageUploader
          id="quiz-logo"
          remoteUrl={displayUrl}
          onSelect={handleUpload}
          onRemove={displayUrl ? handleRemove : undefined}
          disabled={isUploading}
          uploading={isUploading}
          accept={ACCEPTED_IMAGE_TYPES}
          maxSizeBytes={MAX_SIZE_BYTES}
          aspectRatioClassName="aspect-[4/3]"
          placeholder={
            <div className="flex flex-col items-center gap-2 px-4 text-center">
              <svg
                className="h-10 w-10 text-slate-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              <div>
                <span className="font-medium">
                  {isUploading ? 'Uploading…' : 'Drop logo here'}
                </span>
                <span className="mt-1 block text-[11px] text-slate-500">
                  or click to browse
                </span>
              </div>
            </div>
          }
          helpText={
            error ? (
              <span className="text-[11px] text-rose-600">{error}</span>
            ) : (
              'PNG, JPG, WebP, or SVG · up to 2 MB'
            )
          }
          removeLabel={null}
          onRejected={handleRejected}
          errorFormatter={() =>
            'Logo must be PNG, JPG, WebP, or SVG under 2 MB.'
          }
        />
      </div>
    </div>
  );
}
