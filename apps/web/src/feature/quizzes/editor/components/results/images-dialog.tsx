import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
import { Button } from '@aery/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@aery/ui/components/dialog';
import { ImageUploader } from '@aery/ui/components/image-uploader';
import { Input } from '@aery/ui/components/input';
import { toast } from '@aery/ui/components/sonner';
import { processImageForUpload } from '@aery/ui/lib/image-processing';
import { useMutation } from 'convex/react';
import { Trash2 } from 'lucide-react';
import { useCallback, useState } from 'react';
import type { FileRejection } from 'react-dropzone';
import { z } from 'zod';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { useStorageUrl } from '@/hooks/use-storage-url';

const ACCEPTED_IMAGE_TYPES = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
} as const;

const MAX_SIZE_BYTES = 10 * 1024 * 1024;
const MAX_IMAGES = 20;

interface ImagesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface PendingImage {
  id: string;
  storageId: Id<'_storage'>;
  previewUrl: string | null;
  description: string;
}

export function ImagesDialog({ open, onOpenChange }: ImagesDialogProps) {
  const images = useQuizDraftStore(s => s.draft?.results?.images ?? []);
  const addImageAction = useQuizDraftStore(s => s.addImage);
  const updateImageAction = useQuizDraftStore(s => s.updateImage);
  const removeImageAction = useQuizDraftStore(s => s.removeImage);
  const generateUploadUrl = useMutation(api.uploads.generateUploadUrl);
  const deleteFile = useMutation(api.uploads.deleteFile);

  const [uploadingCount, setUploadingCount] = useState(0);
  const [pendingImages, setPendingImages] = useState<PendingImage[]>([]);

  const handleUpload = useCallback(
    async (file: File) => {
      if (images.length + pendingImages.length >= MAX_IMAGES) {
        toast.error(`Maximum ${MAX_IMAGES} images allowed`);
        return;
      }

      setUploadingCount(prev => prev + 1);
      try {
        // Process image
        const { file: processedFile } = await processImageForUpload(file, {
          preset: 'default',
        });

        // Upload to storage
        const url = await generateUploadUrl({});
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': processedFile.type || 'application/octet-stream' },
          body: processedFile,
        });

        if (!res.ok) {
          throw new Error(`Upload failed (${res.status})`);
        }

        const json = await res.json();
        const parsed = z.object({ storageId: z.string() }).safeParse(json);

        if (!parsed.success) {
          throw new Error('Upload succeeded but response format is invalid');
        }

        const storageId = parsed.data.storageId as Id<'_storage'>;

        // Create preview URL
        const previewUrl = URL.createObjectURL(processedFile);

        // Add to pending images list
        setPendingImages(prev => [
          ...prev,
          {
            id: crypto.randomUUID(),
            storageId,
            previewUrl,
            description: '',
          },
        ]);

        toast.success('Image uploaded successfully');
      } catch (error) {
        console.error('Upload error:', error);
        toast.error('Upload failed. Please try again.');
      } finally {
        setUploadingCount(prev => prev - 1);
      }
    },
    [images.length, pendingImages.length, generateUploadUrl]
  );

  const handleUpdatePendingDescription = useCallback((id: string, description: string) => {
    setPendingImages(prev => prev.map(img => (img.id === id ? { ...img, description } : img)));
  }, []);

  const handleRemovePending = useCallback(
    (id: string) => {
      setPendingImages(prev => {
        const image = prev.find(img => img.id === id);
        if (image?.previewUrl?.startsWith('blob:')) {
          URL.revokeObjectURL(image.previewUrl);
        }
        // For pending images, also delete from storage if they were uploaded
        if (image?.storageId) {
          deleteFile({ storageId: image.storageId }).catch(error => {
            console.error('Failed to delete pending image:', error);
          });
        }
        return prev.filter(img => img.id !== id);
      });
    },
    [deleteFile]
  );

  const handleUpdateExistingDescription = useCallback(
    (storageId: Id<'_storage'>, description: string) => {
      updateImageAction(storageId, description);
    },
    [updateImageAction]
  );

  const handleRemoveExisting = useCallback(
    async (storageId: Id<'_storage'>) => {
      try {
        // Delete file from storage first
        await deleteFile({ storageId });
        // Then remove from store
        removeImageAction(storageId);
      } catch (error) {
        console.error('Failed to delete file:', error);
        toast.error('Failed to delete image. Please try again.');
      }
    },
    [deleteFile, removeImageAction]
  );

  const handleSave = useCallback(() => {
    // Add all pending images to the store
    pendingImages.forEach(img => {
      addImageAction(img.storageId, img.description);
    });

    // Clean up preview URLs
    pendingImages.forEach(img => {
      if (img.previewUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(img.previewUrl);
      }
    });

    setPendingImages([]);
    onOpenChange(false);
  }, [pendingImages, addImageAction, onOpenChange]);

  const handleCancel = useCallback(() => {
    // Clean up preview URLs for pending images
    pendingImages.forEach(img => {
      if (img.previewUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(img.previewUrl);
      }
    });
    setPendingImages([]);
    onOpenChange(false);
  }, [pendingImages, onOpenChange]);

  const handleRejected = useCallback((rejections: FileRejection[]) => {
    if (rejections.length === 0) return;
    toast.error('Images must be JPG, PNG, or WebP under 10 MB.');
  }, []);

  const totalImages = images.length + pendingImages.length;
  const canUpload = totalImages < MAX_IMAGES && uploadingCount === 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Manage Images</DialogTitle>
          <DialogDescription>
            Upload images that the LLM may include in personalized results. Maximum {MAX_IMAGES}{' '}
            images.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-4">
          {/* Existing images */}
          {images.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-medium">Current Images ({images.length})</h3>
              <div className="grid grid-cols-2 gap-4">
                {images.map(image => (
                  <ExistingImageCard
                    key={image.storageId}
                    storageId={image.storageId}
                    description={image.description}
                    onUpdateDescription={handleUpdateExistingDescription}
                    onRemove={handleRemoveExisting}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Pending images */}
          {pendingImages.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-medium">New Images ({pendingImages.length})</h3>
              <div className="grid grid-cols-2 gap-4">
                {pendingImages.map(image => (
                  <PendingImageCard
                    key={image.id}
                    id={image.id}
                    previewUrl={image.previewUrl}
                    description={image.description}
                    onUpdateDescription={handleUpdatePendingDescription}
                    onRemove={handleRemovePending}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Upload area */}
          {canUpload && (
            <div className="space-y-2">
              <h3 className="text-sm font-medium">
                Add Images ({totalImages}/{MAX_IMAGES})
              </h3>
              <ImageUploader
                id="results-images-upload"
                onSelect={handleUpload}
                disabled={!canUpload}
                uploading={uploadingCount > 0}
                accept={ACCEPTED_IMAGE_TYPES}
                maxSizeBytes={MAX_SIZE_BYTES}
                aspectRatioClassName="aspect-video"
                helpText="JPG, PNG, or WebP · up to 10 MB"
                onRejected={handleRejected}
                errorFormatter={() => 'Images must be JPG, PNG, or WebP under 10 MB.'}
              />
            </div>
          )}

          {totalImages >= MAX_IMAGES && (
            <p className="text-sm text-slate-500">Maximum number of images reached</p>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleCancel} disabled={uploadingCount > 0}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={uploadingCount > 0}>
            {uploadingCount > 0 ? 'Uploading...' : 'Save Changes'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ExistingImageCard({
  storageId,
  description,
  onUpdateDescription,
  onRemove,
}: {
  storageId: Id<'_storage'>;
  description: string;
  onUpdateDescription: (storageId: Id<'_storage'>, description: string) => void;
  onRemove: (storageId: Id<'_storage'>) => void;
}) {
  const url = useStorageUrl(storageId);

  return (
    <div className="space-y-2">
      <div className="group relative aspect-square overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
        {url ? (
          <img src={url} alt="" className="h-full w-full object-contain" />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <span className="text-xs text-slate-400">Loading...</span>
          </div>
        )}
        <button
          type="button"
          onClick={() => onRemove(storageId)}
          className="absolute top-2 right-2 hidden rounded-full bg-black/60 p-1.5 text-white shadow-sm transition hover:bg-black/80 group-hover:flex"
          aria-label="Remove image"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
      <Input
        placeholder="Describe this image..."
        value={description}
        onChange={e => onUpdateDescription(storageId, e.target.value)}
        className="text-xs"
      />
    </div>
  );
}

function PendingImageCard({
  id,
  previewUrl,
  description,
  onUpdateDescription,
  onRemove,
}: {
  id: string;
  previewUrl: string | null;
  description: string;
  onUpdateDescription: (id: string, description: string) => void;
  onRemove: (id: string) => void;
}) {
  return (
    <div className="space-y-2">
      <div className="group relative aspect-square overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
        {previewUrl ? (
          <img src={previewUrl} alt="" className="h-full w-full object-contain" />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <span className="text-xs text-slate-400">Processing...</span>
          </div>
        )}
        <div className="absolute top-2 left-2 rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-medium text-white">
          New
        </div>
        <button
          type="button"
          onClick={() => onRemove(id)}
          className="absolute top-2 right-2 hidden rounded-full bg-black/60 p-1.5 text-white shadow-sm transition hover:bg-black/80 group-hover:flex"
          aria-label="Remove image"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
      <Input
        placeholder="Describe this image..."
        value={description}
        onChange={e => onUpdateDescription(id, e.target.value)}
        className="text-xs"
      />
    </div>
  );
}
