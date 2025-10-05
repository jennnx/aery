import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Question } from '@aery/types';
import type { Id } from '@aery/backend/_generated/dataModel';
import { useDropzone, type FileRejection } from 'react-dropzone';
import { Button } from '@aery/ui/components/button';
import { Input } from '@aery/ui/components/input';
import { Label } from '@aery/ui/components/label';
import { Badge } from '@aery/ui/components/badge';
import { cn } from '@aery/ui/lib/utils';
import { toast } from '@aery/ui/components/sonner';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import { useStorageUrl } from '@/hooks/use-storage-url';

type Mode = 'none' | 'single' | 'grid';

const ACCEPTED_IMAGE_TYPES = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
} as const;

const MAX_SIZE_BYTES = 10 * 1024 * 1024;

const isStorageId = (value: string): value is Id<'_storage'> =>
  value.trim().length > 0;

const deriveMode = (question: Question): Mode => {
  if (question.images?.length === 1) return 'single';
  if (question.images?.length === 4) return 'grid';
  return 'none';
};

type PendingPreviews = Record<number, string>;

function revokeUrl(url: string | null | undefined) {
  if (url && url.startsWith('blob:')) {
    URL.revokeObjectURL(url);
  }
}

function ImageSlot({
  id,
  label,
  existingUrl,
  pendingUrl,
  onDropFile,
  onClearPending,
  disabled,
  compact,
}: {
  id: string;
  label: string;
  existingUrl: string | null;
  pendingUrl: string | undefined;
  onDropFile: (file: File) => void;
  onClearPending: () => void;
  disabled?: boolean;
  compact?: boolean;
}) {
  const [error, setError] = useState<string | null>(null);

  const handleDrop = useCallback(
    (files: Array<File>) => {
      const file = files[0];
      if (!file) return;
      setError(null);
      onDropFile(file);
    },
    [onDropFile]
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
    disabled,
    accept: ACCEPTED_IMAGE_TYPES,
  });

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label
          htmlFor={id}
          className="text-xs font-medium tracking-wide uppercase"
        >
          {label}
        </Label>
        {pendingUrl ? (
          <Badge variant="outline" className="text-[10px] uppercase">
            Preview only
          </Badge>
        ) : null}
      </div>
      <div
        {...getRootProps({
          className: cn(
            'group relative flex cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-dashed text-xs transition',
            compact ? 'aspect-square' : 'aspect-[4/3]',
            isDragActive
              ? 'border-primary bg-primary/5 text-primary'
              : 'border-slate-300 bg-slate-50/60 text-slate-500 hover:border-slate-400 hover:bg-slate-100',
            disabled && 'cursor-not-allowed opacity-60'
          ),
        })}
      >
        <input id={id} {...getInputProps()} />
        {existingUrl || pendingUrl ? (
          <img
            src={pendingUrl ?? existingUrl ?? ''}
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
        {pendingUrl ? (
          <button
            type="button"
            onClick={event => {
              event.stopPropagation();
              onClearPending();
            }}
            className="absolute top-2 right-2 rounded-full bg-black/70 px-2 py-1 text-[10px] font-medium tracking-wide text-white uppercase shadow"
          >
            Clear preview
          </button>
        ) : null}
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

  const [mode, setMode] = useState<Mode>(() => deriveMode(question));
  const [singleInput, setSingleInput] = useState<string>('');
  const [gridInputs, setGridInputs] = useState<Array<string>>(['', '', '', '']);
  const [pendingPreviews, setPendingPreviews] = useState<PendingPreviews>({});

  useEffect(() => {
    setMode(deriveMode(question));
    setSingleInput(question.images?.[0] ? String(question.images[0]) : '');
    setGridInputs(
      question.images?.length === 4
        ? question.images.map(id => String(id))
        : ['', '', '', '']
    );
    setPendingPreviews(prev => {
      Object.values(prev).forEach(url => revokeUrl(url));
      return {};
    });
  }, [question]);

  useEffect(() => {
    return () => {
      Object.values(pendingPreviews).forEach(url => revokeUrl(url));
    };
  }, [pendingPreviews]);

  const singleUrl = useStorageUrl(
    question.images?.length === 1 ? (question.images[0] ?? null) : null
  );
  const gridUrl0 = useStorageUrl(
    question.images?.length === 4 ? (question.images[0] ?? null) : null
  );
  const gridUrl1 = useStorageUrl(
    question.images?.length === 4 ? (question.images[1] ?? null) : null
  );
  const gridUrl2 = useStorageUrl(
    question.images?.length === 4 ? (question.images[2] ?? null) : null
  );
  const gridUrl3 = useStorageUrl(
    question.images?.length === 4 ? (question.images[3] ?? null) : null
  );
  const gridUrls = [gridUrl0, gridUrl1, gridUrl2, gridUrl3];

  const handleModeChange = useCallback(
    (next: Mode) => {
      setMode(next);
      if (next === 'none') {
        setQuestionImages(question.id, null);
        setSingleInput('');
        setGridInputs(['', '', '', '']);
        return;
      }
      if (next === 'single') {
        if (question.images?.length === 1) {
          setSingleInput(String(question.images[0]));
        } else {
          setQuestionImages(question.id, null);
          setSingleInput('');
        }
        setGridInputs(['', '', '', '']);
        return;
      }
      if (next === 'grid') {
        if (question.images?.length === 4) {
          setGridInputs(question.images.map(id => String(id)));
        } else {
          setGridInputs(['', '', '', '']);
          setQuestionImages(question.id, null);
        }
        setSingleInput('');
      }
    },
    [question, setQuestionImages]
  );

  const setPreviewForSlot = useCallback((slot: number, file: File) => {
    const url = URL.createObjectURL(file);
    setPendingPreviews(prev => {
      const next: PendingPreviews = { ...prev };
      if (next[slot]) revokeUrl(next[slot]);
      next[slot] = url;
      return next;
    });
    toast.success('Preview ready. Storage upload coming soon.');
  }, []);

  const clearPendingForSlot = useCallback((slot: number) => {
    setPendingPreviews(prev => {
      const next: PendingPreviews = { ...prev };
      if (next[slot]) {
        revokeUrl(next[slot]);
        delete next[slot];
      }
      return next;
    });
  }, []);

  const onAttachSingle = useCallback(() => {
    const trimmed = singleInput.trim();
    if (!isStorageId(trimmed)) {
      toast.error('Enter a storage ID before attaching.');
      return;
    }
    setQuestionImages(question.id, [trimmed as Id<'_storage'>]);
    toast.success('Attached image to question.');
  }, [question.id, setQuestionImages, singleInput]);

  const onClearSingle = useCallback(() => {
    setQuestionImages(question.id, null);
    setSingleInput('');
    clearPendingForSlot(0);
  }, [question.id, setQuestionImages, clearPendingForSlot]);

  const canAttachGrid = useMemo(
    () => gridInputs.every(value => isStorageId(value.trim())),
    [gridInputs]
  );

  const onAttachGrid = useCallback(() => {
    if (!canAttachGrid) {
      toast.error('Provide four storage IDs before attaching.');
      return;
    }
    const next = gridInputs.map(value => value.trim() as Id<'_storage'>);
    setQuestionImages(question.id, next);
    toast.success('Attached 4-up image set.');
  }, [canAttachGrid, gridInputs, question.id, setQuestionImages]);

  const onClearGrid = useCallback(() => {
    setQuestionImages(question.id, null);
    setGridInputs(['', '', '', '']);
    [0, 1, 2, 3].forEach(clearPendingForSlot);
  }, [clearPendingForSlot, question.id, setQuestionImages]);

  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <h3 className="text-base font-semibold">Question media</h3>
        <p className="text-muted-foreground text-sm">
          Illustrate the question with an optional hero image or a four-image
          grid.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant={mode === 'none' ? 'default' : 'outline'}
          size="sm"
          onClick={() => handleModeChange('none')}
        >
          No image
        </Button>
        <Button
          type="button"
          variant={mode === 'single' ? 'default' : 'outline'}
          size="sm"
          onClick={() => handleModeChange('single')}
        >
          Single image
        </Button>
        <Button
          type="button"
          variant={mode === 'grid' ? 'default' : 'outline'}
          size="sm"
          onClick={() => handleModeChange('grid')}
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
            pendingUrl={pendingPreviews[0]}
            onDropFile={file => setPreviewForSlot(0, file)}
            onClearPending={() => clearPendingForSlot(0)}
          />
          <div className="space-y-2">
            <Label
              htmlFor={`${question.id}-storage-single`}
              className="text-xs font-semibold tracking-wide text-slate-600 uppercase"
            >
              Storage ID
            </Label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                id={`${question.id}-storage-single`}
                value={singleInput}
                onChange={event => setSingleInput(event.target.value)}
                placeholder="storageId from uploads"
                className="sm:max-w-md"
              />
              <Button
                type="button"
                onClick={onAttachSingle}
                disabled={!isStorageId(singleInput.trim())}
              >
                Attach
              </Button>
            </div>
            {question.images?.length === 1 ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-slate-600 hover:text-slate-900"
                onClick={onClearSingle}
              >
                Remove image
              </Button>
            ) : null}
          </div>
          <p className="text-muted-foreground text-xs">
            Upload handling is not wired yet—use the storage ID once it&apos;s
            available to persist this media.
          </p>
        </div>
      ) : null}

      {mode === 'grid' ? (
        <div className="space-y-4 rounded-lg border border-slate-200/80 bg-white p-4 shadow-sm">
          <div className="grid gap-4 sm:grid-cols-2">
            {[0, 1, 2, 3].map(index => (
              <div key={index} className="space-y-3">
                <ImageSlot
                  id={`${question.id}-grid-${index}`}
                  label={`Image ${index + 1}`}
                  existingUrl={gridUrls[index] ?? null}
                  pendingUrl={pendingPreviews[index]}
                  onDropFile={file => setPreviewForSlot(index, file)}
                  onClearPending={() => clearPendingForSlot(index)}
                  compact
                />
                <Input
                  value={gridInputs[index]}
                  onChange={event =>
                    setGridInputs(prev => {
                      const next = [...prev];
                      next[index] = event.target.value;
                      return next;
                    })
                  }
                  placeholder="storageId"
                />
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              onClick={onAttachGrid}
              disabled={!canAttachGrid}
            >
              Attach all 4 images
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-slate-600 hover:text-slate-900"
              onClick={onClearGrid}
            >
              Clear images
            </Button>
          </div>
          <p className="text-muted-foreground text-xs">
            Upload support is coming soon. Drop files to preview layouts, then
            paste the storage IDs once generated to save them.
          </p>
        </div>
      ) : null}
    </section>
  );
}
