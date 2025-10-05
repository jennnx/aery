import * as React from 'react';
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
import { useMutation, useAction } from 'convex/react';
import { api } from '@aery/backend/_generated/api';
import { Loader2, X } from 'lucide-react';
import { ImageCropDialog } from './image-crop-dialog';
import { processImageForUpload } from '@/lib/image-processing';

type Mode = 'none' | 'single' | 'grid';

const ACCEPTED_IMAGE_TYPES = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
} as const;

const MAX_SIZE_BYTES = 10 * 1024 * 1024;

const deriveMode = (question: Question): Mode => {
  if (!question.images || question.images.length === 0) return 'none';
  const firstImage = question.images[0];
  if (firstImage?.role === 'single') return 'single';
  if (firstImage?.role === 'grid') return 'grid';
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
  onRemove,
  onUpload,
  disabled,
  uploading,
  compact,
}: {
  id: string;
  label: string;
  existingUrl: string | null;
  localPreview: string | null;
  onRemove?: () => void;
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
        {displayUrl && onRemove ? (
          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              onRemove();
            }}
            className={cn(
              'absolute top-2 right-2 hidden rounded-full bg-black/30 p-1 text-white shadow-sm transition group-hover:flex',
              'cursor-pointer hover:bg-black/70'
            )}
            aria-label="Remove image"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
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
  const processImageVariants = useAction(
    api.images.process.processImageVariants
  );

  // Track user's selected mode - only derive initially, then let user control it
  const [mode, setMode] = useState<Mode>(() => deriveMode(question));
  const [uploadingSlot, setUploadingSlot] = useState<number | null>(null);
  const [localPreviews, setLocalPreviews] = useState<Record<number, string>>(
    {}
  );

  // State for crop dialog
  const [cropDialog, setCropDialog] = useState<{
    open: boolean;
    imageSrc: string;
    fileName: string;
    slotIndex: number;
  } | null>(null);

  // Only update mode if question ID changes (switching to a different question)
  const prevQuestionIdRef = React.useRef(question.id);
  useEffect(() => {
    if (prevQuestionIdRef.current !== question.id) {
      setMode(deriveMode(question));
      prevQuestionIdRef.current = question.id;
    }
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
  // For grid, find images by their slotIndex
  const findGridImage = (slotIdx: number) =>
    question.images?.find(
      img => img.role === 'grid' && img.slotIndex === slotIdx
    );

  const gridUrl0 = useStorageUrl(findGridImage(0)?.storageId ?? null);
  const gridUrl1 = useStorageUrl(findGridImage(1)?.storageId ?? null);
  const gridUrl2 = useStorageUrl(findGridImage(2)?.storageId ?? null);
  const gridUrl3 = useStorageUrl(findGridImage(3)?.storageId ?? null);
  const gridUrls = [gridUrl0, gridUrl1, gridUrl2, gridUrl3];

  const handleModeChange = useCallback(
    (next: Mode) => {
      const currentRole = question.images?.[0]?.role;

      setMode(next);

      // Clear images when switching modes or selecting 'none'
      if (next === 'none') {
        setQuestionImages(question.id, null);
        setLocalPreviews(prev => {
          Object.values(prev).forEach(url => revokeUrl(url));
          return {};
        });
        return;
      }

      // Clear images when switching between single <-> grid
      if (next === 'single' && currentRole === 'grid') {
        setQuestionImages(question.id, null);
        setLocalPreviews(prev => {
          Object.values(prev).forEach(url => revokeUrl(url));
          return {};
        });
        return;
      }

      if (next === 'grid' && currentRole === 'single') {
        setQuestionImages(question.id, null);
        setLocalPreviews(prev => {
          Object.values(prev).forEach(url => revokeUrl(url));
          return {};
        });
        return;
      }
    },
    [question, setQuestionImages]
  );

  /**
   * Process and upload a file to storage
   */
  const uploadFileToStorage = useCallback(
    async (file: File): Promise<Id<'_storage'>> => {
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
      return storageId;
    },
    [generateUploadUrl]
  );

  const handleUploadSingle = useCallback(
    async (file: File) => {
      if (uploadingSlot !== null) return;
      setUploadingSlot(0);
      try {
        // Process image (resize and compress to ~1MB)
        const { file: processedFile } = await processImageForUpload(file, {
          role: 'single',
        });

        // Upload processed file
        const storageId = await uploadFileToStorage(processedFile);

        // Generate WebP variants on server
        const variants = await processImageVariants({
          storageId,
          role: 'single',
        });

        // Update question with complete image data
        setQuestionImages(question.id, [
          { storageId, role: 'single' as const, variants },
        ]);

        const objectUrl = URL.createObjectURL(processedFile);
        setLocalPreviews(prev => {
          if (prev[0]) revokeUrl(prev[0]);
          return { 0: objectUrl };
        });
        toast.success('Image uploaded successfully!');
      } catch (error) {
        console.error('Upload error:', error);
        toast.error('Upload failed. Please try again.');
      } finally {
        setUploadingSlot(null);
      }
    },
    [
      question.id,
      setQuestionImages,
      uploadFileToStorage,
      processImageVariants,
      uploadingSlot,
    ]
  );

  /**
   * Handle grid image file selection - open crop dialog first
   */
  const handleUploadGrid = useCallback(
    async (file: File, slotIndex: number) => {
      if (uploadingSlot !== null) return;

      // Create blob URL for cropping
      const imageSrc = URL.createObjectURL(file);

      // Open crop dialog
      setCropDialog({
        open: true,
        imageSrc,
        fileName: file.name,
        slotIndex,
      });
    },
    [uploadingSlot]
  );

  /**
   * Handle completed crop - process and upload
   */
  const handleCropComplete = useCallback(
    async (croppedFile: File) => {
      const slotIndex = cropDialog?.slotIndex;
      if (slotIndex === undefined) return;

      setUploadingSlot(slotIndex);
      try {
        // Process cropped image (resize and compress to ~1MB)
        const { file: processedFile } = await processImageForUpload(
          croppedFile,
          {
            role: 'grid',
          }
        );

        // Upload processed file
        const storageId = await uploadFileToStorage(processedFile);

        // Generate WebP variants on server
        const variants = await processImageVariants({
          storageId,
          role: 'grid',
        });

        // Get existing grid images or create new array
        const currentImages =
          question.images?.filter(img => img.role === 'grid') ?? [];

        // Remove any existing image at this slot and add the new one
        const filteredImages = currentImages.filter(
          img => img.slotIndex !== slotIndex
        );
        const newImage = {
          storageId,
          role: 'grid' as const,
          slotIndex,
          variants,
        };

        // Add new image and sort by slotIndex
        const nextImages = [...filteredImages, newImage].sort(
          (a, b) => (a.slotIndex ?? 0) - (b.slotIndex ?? 0)
        );

        setQuestionImages(question.id, nextImages);

        const objectUrl = URL.createObjectURL(processedFile);
        setLocalPreviews(prev => {
          const next = { ...prev };
          if (next[slotIndex]) revokeUrl(next[slotIndex]);
          next[slotIndex] = objectUrl;
          return next;
        });
        toast.success(`Image ${slotIndex + 1} uploaded successfully!`);
      } catch (error) {
        console.error('Upload error:', error);
        toast.error('Upload failed. Please try again.');
      } finally {
        setUploadingSlot(null);
        // Clean up crop dialog
        if (cropDialog?.imageSrc) {
          URL.revokeObjectURL(cropDialog.imageSrc);
        }
        setCropDialog(null);
      }
    },
    [
      cropDialog,
      question.id,
      question.images,
      setQuestionImages,
      uploadFileToStorage,
      processImageVariants,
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

  const handleCloseCropDialog = useCallback(() => {
    if (cropDialog?.imageSrc) {
      URL.revokeObjectURL(cropDialog.imageSrc);
    }
    setCropDialog(null);
  }, [cropDialog]);

  return (
    <>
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
              onRemove={onClearSingle}
              onUpload={handleUploadSingle}
              uploading={uploadingSlot === 0}
            />
            {/* remove button now inline as hover 'x' */}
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
                  onRemove={async () => {
                    // remove only this slot
                    const existing = (question.images ?? []).filter(
                      img => img.role === 'grid'
                    );
                    const next: Question['images'] = existing
                      .filter(img => img.slotIndex !== index)
                      .sort((a, b) => (a.slotIndex ?? 0) - (b.slotIndex ?? 0));
                    // Send null when array is empty to avoid Zod validation error
                    setQuestionImages(
                      question.id,
                      next.length === 0 ? null : next
                    );
                    setLocalPreviews(prev => {
                      if (prev[index]) revokeUrl(prev[index]);
                      const p = { ...prev };
                      delete p[index];
                      return p;
                    });
                  }}
                  onUpload={file => handleUploadGrid(file, index)}
                  uploading={uploadingSlot === index}
                  disabled={uploadingSlot !== null && uploadingSlot !== index}
                  compact
                />
              ))}
            </div>
            {question.images?.some(img => img.role === 'grid') ? (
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

      {/* Crop dialog for grid images */}
      {cropDialog && (
        <ImageCropDialog
          open={cropDialog.open}
          onOpenChange={open => {
            if (!open) {
              handleCloseCropDialog();
            }
          }}
          imageSrc={cropDialog.imageSrc}
          onCropComplete={handleCropComplete}
          originalFileName={cropDialog.fileName}
        />
      )}
    </>
  );
}
