import { useCallback, useEffect, useState } from 'react';
import type { Question } from '@aery/types';
import type { Id } from '@aery/backend/_generated/dataModel';
import { useDropzone, type FileRejection } from 'react-dropzone';
import { Button } from '@aery/ui/components/button';
import { Label } from '@aery/ui/components/label';
import { cn } from '@aery/ui/lib/utils';
import { toast } from '@aery/ui/components/sonner';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import { useStorageUrl } from '@/hooks/use-storage-url';
import { useMutation } from 'convex/react';
import { api } from '@aery/backend/_generated/api';
import { Loader2 } from 'lucide-react';

type Mode = 'none' | 'single' | 'grid';

const ACCEPTED_IMAGE_TYPES = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
} as const;

const MAX_SIZE_BYTES = 10 * 1024 * 1024;

const deriveMode = (question: Question): Mode => {
  if (question.images?.length === 1) return 'single';
  if (question.images?.length === 4) return 'grid';
  return 'none';
};

function revokeUrl(url: string | null | undefined) {
  if (url && url.startsWith('blob:')) {
    URL.revokeObjectURL(url);
  }
}

function ImageSlot({
  id,
  label,
  existingUrl,
  localPreview,
  onUpload,
  disabled,
  uploading,
  compact,
}: {
  id: string;
  label: string;
  existingUrl: string | null;
  localPreview: string | null;
  onUpload: (file: File) => Promise<void>;
  disabled?: boolean;
  uploading?: boolean;
  compact?: boolean;
}) {
  const [error, setError] = useState<string | null>(null);

  const handleDrop = useCallback(
    async (files: Array<File>) => {
      const file = files[0];
      if (!file) return;
      setError(null);
      await onUpload(file);
    },
    [onUpload]
  );

  const handleRejected = useCallback((rejections: FileRejection[]) => {
    if (rejections.length === 0) return;
    const first = rejections[0];
    if (first?.errors && first.errors.length > 0) {
      setError('Images must be JPG, PNG, or WebP under 10 MB.');
      toast.error('Images must be JPG, PNG, or WebP under 10 MB.');
    } else {
      setError('File was not accepted.');
      toast.error('File was not accepted.');
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: handleDrop,
    onDropRejected: handleRejected,
    multiple: false,
    maxSize: MAX_SIZE_BYTES,
    disabled: disabled || uploading,
    accept: ACCEPTED_IMAGE_TYPES,
  });

  const displayUrl = localPreview ?? existingUrl;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label
          htmlFor={id}
          className="text-xs font-medium tracking-wide uppercase"
        >
          {label}
        </Label>
      </div>
      <div
        {...getRootProps({
          className: cn(
            'group relative flex cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-dashed text-xs transition',
            compact ? 'aspect-square' : 'aspect-[4/3]',
            isDragActive
              ? 'border-primary bg-primary/5 text-primary'
              : 'border-slate-300 bg-slate-50/60 text-slate-500 hover:border-slate-400 hover:bg-slate-100',
            (disabled || uploading) && 'cursor-not-allowed opacity-60'
          ),
        })}
      >
        <input id={id} {...getInputProps()} />
        {displayUrl ? (
          <img
            src={displayUrl}
            alt="Question illustration"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex flex-col items-center gap-1 text-center">
            <span className="font-medium">Drop image</span>
            <span className="text-[11px] text-slate-500">
              or click to browse
            </span>
          </div>
        )}
        {uploading && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40">
            <Loader2 className="h-6 w-6 animate-spin text-white" />
          </div>
        )}
      </div>
      {error ? (
        <p className="text-[11px] text-rose-600">{error}</p>
      ) : (
        <p className="text-[11px] text-slate-500">
          JPG, PNG, or WebP · up to 10 MB
        </p>
      )}
    </div>
  );
}

export function QuestionMediaManager({ question }: { question: Question }) {
  const setQuestionImages = useQuizDraftStore(s => s.setQuestionImages);
  const quizId = useQuizDraftStore(s => s.quizId);
  const generateUploadUrl = useMutation(api.uploads.generateUploadUrl);
  const clearQuestionImages = useMutation(
    api.quizzes.mutations.clearQuestionImages
  );

  const [mode, setMode] = useState<Mode>(() => deriveMode(question));
  const [uploadingSlot, setUploadingSlot] = useState<number | null>(null);
  const [localPreviews, setLocalPreviews] = useState<Record<number, string>>(
    {}
  );

  useEffect(() => {
    setMode(deriveMode(question));
  }, [question]);

  useEffect(() => {
    return () => {
      Object.values(localPreviews).forEach(url => revokeUrl(url));
    };
  }, [localPreviews]);

  const singleUrl = useStorageUrl(
    question.images?.length === 1
      ? (question.images[0]?.storageId ?? null)
      : null
  );
  const gridUrl0 = useStorageUrl(
    question.images?.length === 4
      ? (question.images[0]?.storageId ?? null)
      : null
  );
  const gridUrl1 = useStorageUrl(
    question.images?.length === 4
      ? (question.images[1]?.storageId ?? null)
      : null
  );
  const gridUrl2 = useStorageUrl(
    question.images?.length === 4
      ? (question.images[2]?.storageId ?? null)
      : null
  );
  const gridUrl3 = useStorageUrl(
    question.images?.length === 4
      ? (question.images[3]?.storageId ?? null)
      : null
  );
  const gridUrls = [gridUrl0, gridUrl1, gridUrl2, gridUrl3];

  const handleModeChange = useCallback(
    (next: Mode) => {
      setMode(next);
      if (next === 'none') {
        setQuestionImages(question.id, null);
        setLocalPreviews(prev => {
          Object.values(prev).forEach(url => revokeUrl(url));
          return {};
        });
        return;
      }
      if (next === 'single') {
        if (question.images?.length !== 1) {
          setQuestionImages(question.id, null);
        }
        setLocalPreviews(prev => {
          Object.values(prev).forEach(url => revokeUrl(url));
          return {};
        });
        return;
      }
      if (next === 'grid') {
        if (question.images?.length !== 4) {
          setQuestionImages(question.id, null);
        }
        setLocalPreviews(prev => {
          Object.values(prev).forEach(url => revokeUrl(url));
          return {};
        });
      }
    },
    [question, setQuestionImages]
  );

  const handleUploadSingle = useCallback(
    async (file: File) => {
      if (uploadingSlot !== null) return;
      setUploadingSlot(0);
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

        setQuestionImages(question.id, [
          { storageId, role: 'single' as const },
        ]);

        const objectUrl = URL.createObjectURL(file);
        setLocalPreviews(prev => {
          if (prev[0]) revokeUrl(prev[0]);
          return { 0: objectUrl };
        });
        toast.success('Image uploaded successfully!');
      } catch {
        toast.error('Upload failed. Please try again.');
      } finally {
        setUploadingSlot(null);
      }
    },
    [generateUploadUrl, question.id, setQuestionImages, uploadingSlot]
  );

  const handleUploadGrid = useCallback(
    async (file: File, slotIndex: number) => {
      if (uploadingSlot !== null) return;
      setUploadingSlot(slotIndex);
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

        const currentImages =
          question.images?.length === 4
            ? question.images
            : [null, null, null, null];
        const nextImages = [...currentImages];
        nextImages[slotIndex] = { storageId, role: 'grid' as const };

        if (nextImages.every(img => img !== null)) {
          setQuestionImages(
            question.id,
            nextImages.filter(img => img !== null)
          );
        } else {
          setQuestionImages(
            question.id,
            nextImages.filter(img => img !== null)
          );
        }

        const objectUrl = URL.createObjectURL(file);
        setLocalPreviews(prev => {
          const next = { ...prev };
          if (next[slotIndex]) revokeUrl(next[slotIndex]);
          next[slotIndex] = objectUrl;
          return next;
        });
        toast.success(`Image ${slotIndex + 1} uploaded successfully!`);
      } catch {
        toast.error('Upload failed. Please try again.');
      } finally {
        setUploadingSlot(null);
      }
    },
    [
      generateUploadUrl,
      question.id,
      question.images,
      setQuestionImages,
      uploadingSlot,
    ]
  );

  const onClearSingle = useCallback(async () => {
    if (!quizId) return;

    // Optimistically clear from UI
    setQuestionImages(question.id, null);
    setLocalPreviews(prev => {
      if (prev[0]) revokeUrl(prev[0]);
      const next = { ...prev };
      delete next[0];
      return next;
    });

    // Clean up storage blobs in background
    try {
      await clearQuestionImages({ quizId, questionId: question.id });
    } catch {
      // Already cleared from UI, storage cleanup is best-effort
    }
  }, [question.id, quizId, setQuestionImages, clearQuestionImages]);

  const onClearGrid = useCallback(async () => {
    if (!quizId) return;

    // Optimistically clear from UI
    setQuestionImages(question.id, null);
    setLocalPreviews(prev => {
      Object.values(prev).forEach(url => revokeUrl(url));
      return {};
    });

    // Clean up storage blobs in background
    try {
      await clearQuestionImages({ quizId, questionId: question.id });
    } catch {
      // Already cleared from UI, storage cleanup is best-effort
    }
  }, [question.id, quizId, setQuestionImages, clearQuestionImages]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant={mode === 'none' ? 'default' : 'outline'}
          size="sm"
          onClick={() => handleModeChange('none')}
          disabled={uploadingSlot !== null}
        >
          No image
        </Button>
        <Button
          type="button"
          variant={mode === 'single' ? 'default' : 'outline'}
          size="sm"
          onClick={() => handleModeChange('single')}
          disabled={uploadingSlot !== null}
        >
          Single image
        </Button>
        <Button
          type="button"
          variant={mode === 'grid' ? 'default' : 'outline'}
          size="sm"
          onClick={() => handleModeChange('grid')}
          disabled={uploadingSlot !== null}
        >
          4-image grid
        </Button>
      </div>

      {mode === 'single' ? (
        <div className="space-y-4 rounded-lg border border-slate-200/80 bg-white p-4 shadow-sm">
          <ImageSlot
            id={`${question.id}-single`}
            label="Featured image"
            existingUrl={singleUrl ?? null}
            localPreview={localPreviews[0] ?? null}
            onUpload={handleUploadSingle}
            uploading={uploadingSlot === 0}
          />
          {question.images?.length === 1 ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-slate-600 hover:text-slate-900"
              onClick={onClearSingle}
              disabled={uploadingSlot !== null}
            >
              Remove image
            </Button>
          ) : null}
        </div>
      ) : null}

      {mode === 'grid' ? (
        <div className="space-y-4 rounded-lg border border-slate-200/80 bg-white p-4 shadow-sm">
          <div className="grid gap-4 sm:grid-cols-2">
            {[0, 1, 2, 3].map(index => (
              <ImageSlot
                key={index}
                id={`${question.id}-grid-${index}`}
                label={`Image ${index + 1}`}
                existingUrl={gridUrls[index] ?? null}
                localPreview={localPreviews[index] ?? null}
                onUpload={file => handleUploadGrid(file, index)}
                uploading={uploadingSlot === index}
                disabled={uploadingSlot !== null && uploadingSlot !== index}
                compact
              />
            ))}
          </div>
          {question.images?.length === 4 ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-slate-600 hover:text-slate-900"
              onClick={onClearGrid}
              disabled={uploadingSlot !== null}
            >
              Clear all images
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
