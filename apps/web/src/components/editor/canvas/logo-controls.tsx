import { useCallback, useEffect, useState } from 'react';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import { useMutation } from 'convex/react';
import { api } from '@aery/backend/_generated/api';
import { useDropzone, type FileRejection } from 'react-dropzone';
import type { QuizDraftPayload, QuizTheme } from '@aery/types';
import { DEFAULT_QUIZ_THEME } from '@aery/types';
import type { Id } from '@aery/backend/_generated/dataModel';
import { useStorageUrl } from '@/hooks/use-storage-url';
import { toast } from '@aery/ui/components/sonner';
import { cn } from '@aery/ui/lib/utils';
import { Badge } from '@aery/ui/components/badge';
import { Button } from '@aery/ui/components/button';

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
      if (!file || !quizId) return;
      if (file.size > MAX_SIZE_BYTES) {
        setError('Logo must be under 2 MB.');
        toast.error('Logo must be under 2 MB.');
        return;
      }
      setIsUploading(true);
      setError(null);
      try {
        const url = await generateUploadUrl({});
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': file.type || 'application/octet-stream' },
          body: file,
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

        const objectUrl = URL.createObjectURL(file);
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
      } catch (err) {
        setError('Upload failed. Please try again.');
        toast.error('Upload failed. Please try again.');
      } finally {
        setIsUploading(false);
      }
    },
    [draft?.C, generateUploadUrl, quizId, setQuizLogo, setStatePatch]
  );

  const onDrop = useCallback(
    async (acceptedFiles: Array<File>) => {
      const file = acceptedFiles[0];
      if (!file) return;
      await handleUpload(file);
    },
    [handleUpload]
  );

  const handleRejected = useCallback((rejections: FileRejection[]) => {
    if (rejections.length === 0) return;
    const first = rejections[0];
    if (first?.errors && first.errors.length > 0) {
      setError('Logo must be PNG, JPG, WebP, or SVG under 2 MB.');
      toast.error('Logo must be PNG, JPG, WebP, or SVG under 2 MB.');
    } else {
      setError('File was not accepted.');
      toast.error('File was not accepted.');
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    onDropRejected: handleRejected,
    accept: ACCEPTED_IMAGE_TYPES,
    maxSize: MAX_SIZE_BYTES,
    multiple: false,
    disabled: isUploading,
  });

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
      <div
        {...getRootProps({
          className: cn(
            'group relative flex cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-dashed text-xs transition',
            'aspect-[16/9]',
            isDragActive
              ? 'border-primary bg-primary/5 text-primary'
              : 'border-slate-300 bg-slate-50/60 text-slate-500 hover:border-slate-400 hover:bg-slate-100',
            isUploading && 'cursor-not-allowed opacity-60'
          ),
        })}
      >
        <input {...getInputProps()} />
        {displayUrl ? (
          <div className="flex h-full w-full items-center justify-center p-6">
            <img
              src={displayUrl}
              alt="Logo preview"
              className="max-h-full max-w-full object-contain"
            />
          </div>
        ) : (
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
                {isUploading ? 'Uploading...' : 'Drop logo here'}
              </span>
              <span className="mt-1 block text-[11px] text-slate-500">
                or click to browse
              </span>
            </div>
          </div>
        )}
        {isUploading ? (
          <Badge
            variant="outline"
            className="absolute top-2 right-2 bg-white/90 text-[10px] uppercase backdrop-blur-sm"
          >
            Uploading...
          </Badge>
        ) : null}
      </div>
      {error ? (
        <p className="text-[11px] text-rose-600">{error}</p>
      ) : (
        <p className="text-[11px] text-slate-500">
          PNG, JPG, WebP, or SVG · up to 2 MB
        </p>
      )}
      {displayUrl ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-slate-600 hover:text-slate-900"
          onClick={e => {
            e.preventDefault();
            handleRemove();
          }}
        >
          Remove logo
        </Button>
      ) : null}
    </div>
  );
}
