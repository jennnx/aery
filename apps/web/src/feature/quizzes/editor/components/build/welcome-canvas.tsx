import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
import { WelcomeScreen } from '@aery/quiz-ui/components/welcome-screen';
import {
  DEFAULT_QUIZ_THEME,
  DEFAULT_WELCOME_IMAGE_FIT,
  type WelcomeScreenConfig,
  type WelcomeScreenImage,
  type WelcomeScreenImageFit,
} from '@aery/types';
import { Button } from '@aery/ui/components/button';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from '@aery/ui/components/field';
import { ImageUploader } from '@aery/ui/components/image-uploader';
import { Input } from '@aery/ui/components/input';
import { Select } from '@aery/ui/components/select';
import { Switch } from '@aery/ui/components/switch';
import { Textarea } from '@aery/ui/components/textarea';
import { processImageForUpload } from '@aery/ui/lib/image-processing';
import { useMutation } from 'convex/react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { useAuthState } from '@/hooks/use-auth-state';
import { useStorageUrl } from '@/hooks/use-storage-url';
import { getWelcomeConfig } from '@/lib/quiz-welcome-utils';
import { CanvasLayout } from '../layout/canvas-layout';
import { MagicInput } from '../ui/magic-input';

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
  const displayUrl = localPreview ?? imageUrl;

  return (
    <FieldGroup>
      <Field>
        <FieldContent>
          <FieldLabel className="text-sm font-medium">Welcome image</FieldLabel>
          <FieldDescription>JPG, PNG, SVG or WebP under 2MB</FieldDescription>
        </FieldContent>
      </Field>
      <ImageUploader
        id="welcome-image"
        remoteUrl={imageUrl}
        previewUrl={localPreview}
        onSelect={onUpload}
        onRemove={displayUrl ? onRemove : undefined}
        disabled={disabled}
        uploading={uploading}
        accept={{
          'image/png': ['.png'],
          'image/jpeg': ['.jpg', '.jpeg'],
          'image/webp': ['.webp'],
          'image/svg+xml': ['.svg'],
        }}
        maxSizeBytes={2_000_000}
        aspectRatioClassName="aspect-[4/3]"
        helpText="JPG, PNG, SVG or WebP under 2MB"
        removeLabel={null}
      />
      {displayUrl ? (
        <Field orientation="horizontal">
          <FieldLabel className="text-sm font-medium">Fit</FieldLabel>
          <Select.Root
            value={objectFit}
            onValueChange={value => onFitChange(value as WelcomeScreenImageFit)}
          >
            <Select.Trigger className="w-32 justify-between text-sm">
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
        </Field>
      ) : null}
    </FieldGroup>
  );
}

export function WelcomeCanvas() {
  const draft = useQuizDraftStore(s => s.draft);
  const quizId = useQuizDraftStore(s => s.quizId);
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
  const welcomeImageUrl = useStorageUrl(welcome.image?.storageId ?? null);
  const { activeBusinessProfileId } = useAuthState();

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
      <div className="flex h-full w-full gap-8">
        <div className="mx-auto h-full w-full max-w-2xl flex-1">
          <section className="space-y-4 @xl:space-y-6 @3xl:space-y-8">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-lg font-semibold">Welcome screen</h2>
                <p className="text-sm text-gray-500">
                  Greet respondents before Question 1 and set the tone for the
                  experience.
                </p>
              </div>
            </div>
            <Field orientation="horizontal">
              <FieldContent>
                <FieldLabel className="text-sm font-medium">Enabled</FieldLabel>
                <FieldDescription>
                  Show welcome screen before quiz starts
                </FieldDescription>
              </FieldContent>
              <Switch
                id="welcome-enabled"
                checked={welcome.enabled}
                onCheckedChange={checked => setEnabled(Boolean(checked))}
              />
            </Field>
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
              <FieldGroup>
                <Field orientation="horizontal">
                  <FieldContent>
                    <FieldLabel className="text-sm font-medium">
                      Layout
                    </FieldLabel>
                    <FieldDescription>
                      {welcome.layout === 'full'
                        ? 'Full page layout centers your message and hides the image panel.'
                        : 'Half page layout splits the screen between your copy and a supporting image.'}
                    </FieldDescription>
                  </FieldContent>
                  <Select.Root
                    value={welcome.layout}
                    onValueChange={value =>
                      setLayout(value as (typeof welcome)['layout'])
                    }
                  >
                    <Select.Trigger className="w-48 justify-between text-sm">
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
                </Field>
                <Field>
                  <FieldLabel
                    htmlFor="welcome-title"
                    className="text-sm font-medium"
                  >
                    Title
                  </FieldLabel>
                  {activeBusinessProfileId && draft && quizId ? (
                    <MagicInput
                      value={welcome.title}
                      onChange={setTitle}
                      placeholder="Welcome to our quiz"
                      businessProfileId={activeBusinessProfileId}
                      quizId={quizId}
                      target={{ kind: 'welcome', field: 'title' }}
                    />
                  ) : (
                    <Input
                      id="welcome-title"
                      value={welcome.title}
                      onChange={e => setTitle(e.target.value)}
                      placeholder="Welcome to our quiz"
                      maxLength={160}
                    />
                  )}
                </Field>
                <Field>
                  <FieldLabel
                    htmlFor="welcome-subtitle"
                    className="text-sm font-medium"
                  >
                    Subtitle
                  </FieldLabel>
                  {activeBusinessProfileId && draft && quizId ? (
                    <MagicInput
                      value={welcome.subtitle ?? ''}
                      onChange={setSubtitle}
                      placeholder="Set expectations or highlight what respondents will get."
                      businessProfileId={activeBusinessProfileId}
                      quizId={quizId}
                      target={{ kind: 'welcome', field: 'subtitle' }}
                    />
                  ) : (
                    <Textarea
                      id="welcome-subtitle"
                      value={welcome.subtitle ?? ''}
                      onChange={e => setSubtitle(e.target.value)}
                      placeholder="Set expectations or highlight what respondents will get."
                      maxLength={400}
                      rows={3}
                    />
                  )}
                </Field>
                <Field>
                  <FieldLabel
                    htmlFor="welcome-cta"
                    className="text-sm font-medium"
                  >
                    CTA label
                  </FieldLabel>
                  {activeBusinessProfileId && draft && quizId ? (
                    <MagicInput
                      value={welcome.ctaLabel}
                      onChange={setCtaLabel}
                      placeholder="Start now"
                      businessProfileId={activeBusinessProfileId}
                      quizId={quizId}
                      target={{ kind: 'welcome', field: 'ctaLabel' }}
                    />
                  ) : (
                    <Input
                      id="welcome-cta"
                      value={welcome.ctaLabel}
                      onChange={e => setCtaLabel(e.target.value)}
                      placeholder="Start now"
                      maxLength={80}
                    />
                  )}
                </Field>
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
              </FieldGroup>
            )}
          </section>
        </div>
        {/* Preview (Right) - Sticky positioned to stay in place while scrolling */}
        <div className="sticky top-12 h-[calc(100vh-12rem)] w-full max-w-[40%] flex-shrink-0 self-start">
          {welcome.enabled ? (
            <WelcomeScreen
              config={welcome}
              theme={theme}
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
