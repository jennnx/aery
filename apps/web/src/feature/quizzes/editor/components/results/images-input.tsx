import { Button } from '@aery/ui/components/button';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { ImagePreview } from './image-preview';
import { ImagesDialog } from './images-dialog';

export function ImagesInput() {
  const images = useQuizDraftStore(s => s.draft?.results?.images ?? []);
  const [isImagesDialogOpen, setIsImagesDialogOpen] = useState(false);
  const imageCount = images.length;

  // Case 1: No images - show "Add Images" button
  if (imageCount === 0) {
    return (
      <>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setIsImagesDialogOpen(true)}
          className="gap-1.5 max-w-fit"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add Images</span>
        </Button>
        <ImagesDialog open={isImagesDialogOpen} onOpenChange={setIsImagesDialogOpen} />
      </>
    );
  }

  // Case 2: 1-3 images - show images horizontally
  if (imageCount <= 3) {
    return (
      <>
        <div className="flex items-center justify-between gap-3">
          <div className="flex gap-2">
            {images.slice(0, 3).map(image => (
              <ImagePreview key={image.storageId} storageId={image.storageId} />
            ))}
          </div>
          <Button variant="outline" size="sm" onClick={() => setIsImagesDialogOpen(true)}>
            Manage Images
          </Button>
        </div>
        <ImagesDialog open={isImagesDialogOpen} onOpenChange={setIsImagesDialogOpen} />
      </>
    );
  }

  // Case 3: 4+ images - show first 3 and "+X more"
  const remainingCount = imageCount - 3;
  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <div className="flex gap-2">
          {images.slice(0, 3).map(image => (
            <ImagePreview key={image.storageId} storageId={image.storageId} />
          ))}
          <div className="flex h-16 w-16 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
            +{remainingCount} more
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={() => setIsImagesDialogOpen(true)}>
          Manage Images
        </Button>
      </div>
      <ImagesDialog open={isImagesDialogOpen} onOpenChange={setIsImagesDialogOpen} />
    </>
  );
}
