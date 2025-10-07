import * as React from 'react';
import { useCallback, useEffect, useState } from 'react';
import type { Question } from '@aery/types';
import type { Id } from '@aery/backend/_generated/dataModel';
import { Button } from '@aery/ui/components/button';
import { ButtonGroup } from '@aery/ui/components/button-group';
import { Label } from '@aery/ui/components/label';
import { toast } from '@aery/ui/components/sonner';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { useStorageUrl } from '@/hooks/use-storage-url';
import { useMutation, useAction } from 'convex/react';
import { api } from '@aery/backend/_generated/api';
import { ImageCropDialog } from '../ui/image-crop-dialog';
import { ImageUploader } from '@aery/ui/components/image-uploader';
import { processImageForUpload } from '@aery/ui/lib/image-processing';
import type { FileRejection } from 'react-dropzone';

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
  const handleRejected = useCallback((rejections: FileRejection[]) => {
    if (rejections.length === 0) return;
    toast.error('Images must be JPG, PNG, or WebP under 10 MB.');
  }, []);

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
      <ImageUploader
        id={id}
        remoteUrl={existingUrl}
        previewUrl={localPreview}
        onSelect={onUpload}
        onRemove={onRemove}
        disabled={disabled}
        uploading={uploading}
        accept={ACCEPTED_IMAGE_TYPES}
        maxSizeBytes={MAX_SIZE_BYTES}
        aspectRatioClassName={compact ? 'aspect-square' : 'aspect-[4/3]'}
        helpText="JPG, PNG, or WebP · up to 10 MB"
        removeLabel={null}
        onRejected={handleRejected}
        errorFormatter={() => 'Images must be JPG, PNG, or WebP under 10 MB.'}
      />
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
          preset: 'question-single',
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
            preset: 'question-grid',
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
        <ButtonGroup orientation="horizontal">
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
        </ButtonGroup>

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
