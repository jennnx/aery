import { useCallback, useEffect, useMemo, useState } from 'react';
import { useMutation } from 'convex/react';
import { api } from '@aery/backend/_generated/api';
import { Select } from '@aery/ui/components/select';
import { Label } from '@aery/ui/components/label';
import { Input } from '@aery/ui/components/input';
import { Textarea } from '@aery/ui/components/textarea';
import { Button } from '@aery/ui/components/button';
import { cn } from '@aery/ui/lib/utils';
import SettingsSwitch from '@/components/common/settings-switch';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { getWelcomeConfig } from '@/lib/quiz-welcome-utils';
import { useStorageUrl } from '@/hooks/use-storage-url';
import {
  DEFAULT_QUIZ_THEME,
  DEFAULT_WELCOME_IMAGE_FIT,
  type WelcomeScreenConfig,
  type WelcomeScreenImage,
  type WelcomeScreenImageFit,
} from '@aery/types';
import { WelcomeScreen } from '@aery/quiz-ui/components/welcome-screen';
import type { Id } from '@aery/backend/_generated/dataModel';
import { CanvasLayout } from '../layout/canvas-layout';
import { ImageUploader } from '@aery/ui/components/image-uploader';
import { processImageForUpload } from '@aery/ui/lib/image-processing';

const isStorageId = (value: unknown): value is Id<'_storage'> =>
  typeof value === 'string';

const WELCOME_LAYOUT_LABELS: Record<WelcomeScreenConfig['layout'], string> = {
  full: 'Full page',
  split: 'Half page',
};

const IMAGE_FIT_LABELS: Record<WelcomeScreenImageFit, string> = {
  cover: 'Fill (cover)',
  contain: 'Fit',
};

function ImageControls({
  disabled,
  uploading,
  imageUrl,
  localPreview,
  onUpload,
  onRemove,
  objectFit,
  onFitChange,
}: {
  disabled: boolean;
  uploading: boolean;
  imageUrl: string | null;
  localPreview: string | null;
  onUpload: (file: File) => Promise<void>;
  onRemove: () => void;
  objectFit: WelcomeScreenImageFit;
  onFitChange: (fit: WelcomeScreenImageFit) => void;
}) {
  return (
    <ImageUploader
      remoteUrl={imageUrl}
      previewUrl={localPreview}
      onSelect={onUpload}
      onRemove={imageUrl || localPreview ? onRemove : undefined}
      disabled={disabled}
      uploading={uploading}
      accept={{
        'image/png': ['.png'],
        'image/jpeg': ['.jpg', '.jpeg'],
        'image/webp': ['.webp'],
        'image/svg+xml': ['.svg'],
      }}
      maxSizeBytes={2_000_000}
      removeLabel={null}
      helpText={null}
    >
      {({
        getRootProps,
        getInputProps,
        isDragActive,
        displayUrl,
        remove,
        error,
      }) => (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-20 w-32 items-center justify-center rounded border border-dashed border-gray-200 bg-gray-50">
                {displayUrl ? (
                  <img
                    src={displayUrl}
                    alt="Welcome preview"
                    className={`h-full w-full rounded object-${objectFit === 'contain' ? 'contain' : 'cover'}`}
                  />
                ) : (
                  <span className="px-3 text-center text-xs text-gray-500">
                    Upload an image to fill the visual side of the welcome
                    screen.
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-medium">Welcome image</div>
                <div className="text-xs text-gray-500">
                  JPG, PNG, SVG or WebP under 2MB
                </div>
              </div>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-2">
              {displayUrl ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    remove?.();
                  }}
                  disabled={uploading}
                >
                  Remove
                </Button>
              ) : null}
              <div className="min-w-[200px]">
                <label className="text-xs font-medium">Upload</label>
                <div
                  {...getRootProps({
                    className: cn(
                      'mt-1 flex h-9 cursor-pointer items-center justify-center rounded border border-dashed text-xs',
                      isDragActive
                        ? 'border-primary bg-primary/5'
                        : 'border-gray-300 hover:bg-gray-50'
                    ),
                  })}
                >
                  <input {...getInputProps()} />
                  {uploading
                    ? 'Uploading…'
                    : isDragActive
                      ? 'Drop file here'
                      : 'Drag & drop or click'}
                </div>
                {error ? (
                  <div className="text-[10px] text-red-600">{error}</div>
                ) : null}
              </div>
            </div>
          </div>
          {displayUrl ? (
            <div className="flex items-center gap-2">
              <Label className="text-xs font-medium">Fit</Label>
              <Select.Root
                value={objectFit}
                onValueChange={value =>
                  onFitChange(value as WelcomeScreenImageFit)
                }
              >
                <Select.Trigger className="w-32 justify-between text-xs">
                  <Select.Value>
                    {value =>
                      value
                        ? (IMAGE_FIT_LABELS[value as WelcomeScreenImageFit] ??
                          String(value))
                        : ''
                    }
                  </Select.Value>
                  <Select.Icon />
                </Select.Trigger>
                <Select.Portal>
                  <Select.Positioner>
                    <Select.Popup>
                      <Select.Item value="cover">Fill (cover)</Select.Item>
                      <Select.Item value="contain">Fit</Select.Item>
                    </Select.Popup>
                  </Select.Positioner>
                </Select.Portal>
              </Select.Root>
            </div>
          ) : null}
        </div>
      )}
    </ImageUploader>
  );
}

export function WelcomeCanvas() {
  const draft = useQuizDraftStore(s => s.draft);
  const theme = useQuizDraftStore(s => s.draft?.C.theme ?? DEFAULT_QUIZ_THEME);
  const displayAeryLogo = useQuizDraftStore(
    s => s.draft?.C.displayAeryLogo ?? true
  );
  const setEnabled = useQuizDraftStore(s => s.setWelcomeEnabled);
  const setLayout = useQuizDraftStore(s => s.setWelcomeLayout);
  const setTitle = useQuizDraftStore(s => s.setWelcomeTitle);
  const setSubtitle = useQuizDraftStore(s => s.setWelcomeSubtitle);
  const setCtaLabel = useQuizDraftStore(s => s.setWelcomeCtaLabel);
  const setImage = useQuizDraftStore(s => s.setWelcomeImage);
  const setImageFit = useQuizDraftStore(s => s.setWelcomeImageFit);
  const welcome = useMemo(() => getWelcomeConfig(draft), [draft]);
  const logoStorageId = useQuizDraftStore(
    s => s.draft?.C.logoStorageId ?? null
  );
  const logoUrl = useStorageUrl(logoStorageId);
  const welcomeImageUrl = useStorageUrl(welcome.image?.storageId ?? null);

  const generateUploadUrl = useMutation(api.uploads.generateUploadUrl);

  const [uploading, setUploading] = useState(false);
  const [localPreview, setLocalPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!welcome.image && localPreview) {
      URL.revokeObjectURL(localPreview);
      setLocalPreview(null);
    }
  }, [welcome.image, localPreview]);

  useEffect(() => {
    return () => {
      if (localPreview) {
        URL.revokeObjectURL(localPreview);
      }
    };
  }, [localPreview]);

  const handleUpload = useCallback(
    async (file: File) => {
      if (!file || uploading) return;
      setUploading(true);
      try {
        const isVector = file.type === 'image/svg+xml';
        const processed = isVector
          ? { file }
          : await processImageForUpload(file, {
              preset: 'welcome',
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
        const json = (await res.json()) as { storageId?: unknown };
        if (!isStorageId(json.storageId)) {
          throw new Error('Upload succeeded but no storageId returned');
        }
        const nextImage: WelcomeScreenImage = {
          storageId: json.storageId,
          objectFit: welcome.image?.objectFit ?? DEFAULT_WELCOME_IMAGE_FIT,
        };
        setImage(nextImage);
        const objectUrl = URL.createObjectURL(uploadFile);
        setLocalPreview(prev => {
          if (prev) URL.revokeObjectURL(prev);
          return objectUrl;
        });
      } finally {
        setUploading(false);
      }
    },
    [generateUploadUrl, setImage, uploading, welcome.image?.objectFit]
  );

  const handleRemove = useCallback(() => {
    setImage(null);
    setLocalPreview(prev => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  }, [setImage]);

  const effectiveImageUrl = localPreview ?? welcomeImageUrl ?? null;

  return (
    <CanvasLayout>
      <div className="flex h-full w-full gap-6">
        <div className="mx-auto h-full w-full max-w-2xl flex-1 overflow-auto">
          <section className="space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-lg font-semibold">Welcome screen</h2>
                <p className="text-sm text-gray-500">
                  Greet respondents before Question 1 and set the tone for the
                  experience.
                </p>
              </div>
              <SettingsSwitch
                id="welcome-enabled"
                label="Enabled"
                checked={welcome.enabled}
                onCheckedChange={checked => setEnabled(Boolean(checked))}
              />
            </div>
            {!welcome.enabled ? (
              <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50/70 p-6 text-center">
                <p className="text-sm text-gray-600">
                  The welcome screen is currently disabled. Respondents will
                  jump straight to the first question.
                </p>
                <Button className="mt-4" onClick={() => setEnabled(true)}>
                  Enable welcome screen
                </Button>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Layout</Label>
                  <Select.Root
                    value={welcome.layout}
                    onValueChange={value =>
                      setLayout(value as (typeof welcome)['layout'])
                    }
                  >
                    <Select.Trigger className="w-48 justify-between text-xs">
                      <Select.Value>
                        {value =>
                          value
                            ? (WELCOME_LAYOUT_LABELS[
                                value as WelcomeScreenConfig['layout']
                              ] ?? String(value))
                            : ''
                        }
                      </Select.Value>
                      <Select.Icon />
                    </Select.Trigger>
                    <Select.Portal>
                      <Select.Positioner>
                        <Select.Popup>
                          <Select.Item value="full">Full page</Select.Item>
                          <Select.Item value="split">Half page</Select.Item>
                        </Select.Popup>
                      </Select.Positioner>
                    </Select.Portal>
                  </Select.Root>
                  {welcome.layout === 'full' ? (
                    <p className="text-xs text-gray-500">
                      Full page layout centers your message and hides the image
                      panel.
                    </p>
                  ) : (
                    <p className="text-xs text-gray-500">
                      Half page layout splits the screen between your copy and a
                      supporting image.
                    </p>
                  )}
                </div>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label
                      htmlFor="welcome-title"
                      className="text-sm font-medium"
                    >
                      Title
                    </Label>
                    <Input
                      id="welcome-title"
                      value={welcome.title}
                      onChange={e => setTitle(e.target.value)}
                      placeholder="Welcome to our quiz"
                      maxLength={160}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label
                      htmlFor="welcome-subtitle"
                      className="text-sm font-medium"
                    >
                      Subtitle
                    </Label>
                    <Textarea
                      id="welcome-subtitle"
                      value={welcome.subtitle ?? ''}
                      onChange={e => setSubtitle(e.target.value)}
                      placeholder="Set expectations or highlight what respondents will get."
                      maxLength={400}
                      rows={3}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label
                      htmlFor="welcome-cta"
                      className="text-sm font-medium"
                    >
                      CTA label
                    </Label>
                    <Input
                      id="welcome-cta"
                      value={welcome.ctaLabel}
                      onChange={e => setCtaLabel(e.target.value)}
                      placeholder="Start now"
                      maxLength={80}
                    />
                  </div>
                </div>
                {welcome.layout === 'split' ? (
                  <ImageControls
                    disabled={uploading}
                    uploading={uploading}
                    imageUrl={welcomeImageUrl ?? null}
                    localPreview={localPreview}
                    onUpload={handleUpload}
                    onRemove={handleRemove}
                    objectFit={
                      welcome.image?.objectFit ?? DEFAULT_WELCOME_IMAGE_FIT
                    }
                    onFitChange={setImageFit}
                  />
                ) : null}
              </div>
            )}
          </section>
        </div>
        <div className="h-full w-full max-w-[40%] flex-shrink-0">
          {welcome.enabled ? (
            <WelcomeScreen
              config={welcome}
              theme={theme}
              logoUrl={logoUrl ?? undefined}
              imageUrl={effectiveImageUrl ?? undefined}
              displayAeryLogo={displayAeryLogo}
              surfaceProps={{ className: 'h-full w-full' }}
              preview
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center rounded-lg border border-dashed border-gray-300 bg-gray-50/80 px-6 text-center text-sm text-gray-500">
              Welcome screen disabled. Turn it on to preview the experience.
            </div>
          )}
        </div>
      </div>
    </CanvasLayout>
  );
}
