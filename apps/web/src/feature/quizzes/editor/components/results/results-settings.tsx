import type { Id } from '@aery/backend/_generated/dataModel';
import { Button } from '@aery/ui/components/button';
import { Field, FieldDescription, FieldLabel } from '@aery/ui/components/field';
import { Input } from '@aery/ui/components/input';
import { Textarea } from '@aery/ui/components/textarea';
import { Plus, X } from 'lucide-react';
import { useState } from 'react';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { useStorageUrl } from '@/hooks/use-storage-url';
import { CanvasSection } from '../ui/canvas-section';
import { ImagesDialog } from './images-dialog';

export default function ResultsSettings() {
  const customInstructions = useQuizDraftStore(s => s.draft?.results?.customInstructions ?? '');
  const links = useQuizDraftStore(s => s.draft?.results?.links ?? []);
  const images = useQuizDraftStore(s => s.draft?.results?.images ?? []);
  const setCustomInstructions = useQuizDraftStore(s => s.setCustomInstructions);
  const addLinkAction = useQuizDraftStore(s => s.addLink);
  const updateLinkAction = useQuizDraftStore(s => s.updateLink);
  const removeLinkAction = useQuizDraftStore(s => s.removeLink);

  const [isImagesDialogOpen, setIsImagesDialogOpen] = useState(false);

  const addLink = () => {
    addLinkAction({ id: crypto.randomUUID(), description: '', url: '' });
  };

  const removeLink = (id: string) => {
    removeLinkAction(id);
  };

  const updateLink = (id: string, field: 'description' | 'url', value: string) => {
    updateLinkAction(id, field, value);
  };

  return (
    <CanvasSection
      title="Results Settings"
      subtitle="Configure additional settings for personalized results"
    >
      <div className="space-y-8">
        <Field>
          <FieldLabel className="text-sm font-semibold">Additional Instructions</FieldLabel>
          <FieldDescription>
            Extra guidance for the LLM when generating personalized results
          </FieldDescription>
          <Textarea
            rows={4}
            className="resize-none"
            value={customInstructions}
            onChange={e => setCustomInstructions(e.target.value)}
            placeholder="Add additional instructions for result generation..."
          />
        </Field>

        <Field>
          <FieldLabel className="text-sm font-semibold">Links</FieldLabel>
          <FieldDescription>
            The LLM may include these links in results as it sees fit, or per your instructions
          </FieldDescription>

          <div className="space-y-3">
            {links.map(link => (
              <div key={link.id} className="space-y-2 rounded-lg border border-slate-200 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 space-y-2">
                    <Input
                      placeholder="Link description"
                      value={link.description}
                      onChange={e => updateLink(link.id, 'description', e.target.value)}
                    />
                    <Input
                      placeholder="https://example.com"
                      value={link.url}
                      onChange={e => updateLink(link.id, 'url', e.target.value)}
                    />
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeLink(link.id)}
                    className="shrink-0"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}

            <div className="flex justify-end">
              <Button variant="outline" size="sm" onClick={addLink} className="gap-1.5">
                <Plus className="h-3.5 w-3.5" />
                <span>Add Link</span>
              </Button>
            </div>
          </div>
        </Field>

        <Field>
          <FieldLabel className="text-sm font-semibold">Images</FieldLabel>
          <FieldDescription>
            The LLM may include these images in results as it sees fit, or per your instructions
          </FieldDescription>

          <ImagesInput images={images} onManage={() => setIsImagesDialogOpen(true)} />
        </Field>
      </div>

      <ImagesDialog open={isImagesDialogOpen} onOpenChange={setIsImagesDialogOpen} />
    </CanvasSection>
  );
}

function ImagesInput({
  images,
  onManage,
}: {
  images: Array<{ storageId: Id<'_storage'>; description: string }>;
  onManage: () => void;
}) {
  const imageCount = images.length;

  // Case 1: No images - show "Add Images" button
  if (imageCount === 0) {
    return (
      <Button variant="outline" size="sm" onClick={onManage} className="gap-1.5 max-w-fit">
        <Plus className="h-3.5 w-3.5" />
        <span>Add Images</span>
      </Button>
    );
  }

  // Case 2: 1-3 images - show images horizontally
  if (imageCount <= 3) {
    return (
      <div className="flex items-center justify-between gap-3">
        <div className="flex gap-2">
          {images.slice(0, 3).map(image => (
            <ImagePreview key={image.storageId} storageId={image.storageId} />
          ))}
        </div>
        <Button variant="outline" size="sm" onClick={onManage}>
          Manage Images
        </Button>
      </div>
    );
  }

  // Case 3: 4+ images - show first 3 and "+X more"
  const remainingCount = imageCount - 3;
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex gap-2">
        {images.slice(0, 3).map(image => (
          <ImagePreview key={image.storageId} storageId={image.storageId} />
        ))}
        <div className="flex h-16 w-16 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
          +{remainingCount} more
        </div>
      </div>
      <Button variant="outline" size="sm" onClick={onManage}>
        Manage Images
      </Button>
    </div>
  );
}

function ImagePreview({ storageId }: { storageId: Id<'_storage'> }) {
  const url = useStorageUrl(storageId);

  return (
    <div className="h-16 w-16 overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
      {url ? (
        <img src={url} alt="" className="h-full w-full object-contain" />
      ) : (
        <div className="flex h-full w-full items-center justify-center">
          <span className="text-[10px] text-slate-400">Loading</span>
        </div>
      )}
    </div>
  );
}
