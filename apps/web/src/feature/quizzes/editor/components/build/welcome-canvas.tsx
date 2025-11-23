import { api } from '@aery/backend/_generated/api';
import type { WelcomeScreenImage } from '@aery/types';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@aery/ui/components/select';
import { Switch } from '@aery/ui/components/switch';
import { Textarea } from '@aery/ui/components/textarea';
import { processImageForUpload } from '@aery/ui/lib/image-processing';
import { useMutation } from 'convex/react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { useAppAuth } from '@/hooks/use-app-auth';
import { useStorageUrl } from '@/hooks/use-storage-url';
import { getWelcomeConfig, getWelcomeImageSources, isStorageId } from '@/lib/quiz-welcome-utils';
import { CanvasLayout } from '../layout/canvas-layout';
import { MagicInput } from '../ui/magic-input';

function ImageControls({
  disabled,
  uploading,
  imageUrl,
  localPreview,
  onUpload,
  onRemove,
}: {
  disabled: boolean;
  uploading: boolean;
  imageUrl: string | null;
  localPreview: string | null;
  onUpload: (file: File) => Promise<void>;
  onRemove: () => void;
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
    </FieldGroup>
  );
}

export function WelcomeCanvas() {
  const draft = useQuizDraftStore(s => s.draft);
  const quizId = useQuizDraftStore(s => s.quizId);
  const setEnabled = useQuizDraftStore(s => s.setWelcomeEnabled);
  const setTitle = useQuizDraftStore(s => s.setWelcomeTitle);
  const setSubtitle = useQuizDraftStore(s => s.setWelcomeSubtitle);
  const setCtaLabel = useQuizDraftStore(s => s.setWelcomeCtaLabel);
  const setImage = useQuizDraftStore(s => s.setWelcomeImage);
  const setLayout = useQuizDraftStore(s => s.setWelcomeLayout);
  const welcome = useMemo(() => getWelcomeConfig(draft), [draft]);
  const welcomeImage = welcome.image ?? null;
  const { externalUrl: welcomeExternalUrl, storageId: welcomeImageStorageId } =
    getWelcomeImageSources(welcomeImage);
  const welcomeImageUrl = useStorageUrl(welcomeImageStorageId);
  const { activeBusinessProfileId } = useAppAuth();

  const generateUploadUrl = useMutation(api.uploads.generateUploadUrl);

  const [uploading, setUploading] = useState(false);
  const [localPreview, setLocalPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!welcome.image && localPreview) {
      URL.revokeObjectURL(localPreview);
      setLocalPreview(null);
    }
  }, [welcome.image, localPreview]);

  useEffect(
    () => () => {
      if (localPreview) {
        URL.revokeObjectURL(localPreview);
      }
    },
    [localPreview]
  );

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
    [generateUploadUrl, setImage, uploading]
  );

  const handleRemove = useCallback(() => {
    setImage(null);
    setLocalPreview(prev => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  }, [setImage]);

  return (
    <CanvasLayout>
      <div className="mx-auto h-full w-full max-w-2xl">
        <section className="space-y-4 @xl:space-y-6 @3xl:space-y-8">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-lg font-semibold">Welcome screen</h2>
              <p className="text-sm text-gray-500">
                Greet respondents before Question 1 and set the tone for the experience.
              </p>
            </div>
          </div>
          <Field orientation="horizontal">
            <FieldContent>
              <FieldLabel className="text-sm font-medium">Enabled</FieldLabel>
              <FieldDescription>Show welcome screen before quiz starts</FieldDescription>
            </FieldContent>
            <Switch
              id="welcome-enabled"
              checked={welcome.enabled}
              onCheckedChange={checked => setEnabled(Boolean(checked))}
            />
          </Field>
          {welcome.enabled ? (
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="welcome-title" className="text-sm font-medium">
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
                <FieldLabel htmlFor="welcome-subtitle" className="text-sm font-medium">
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
                <FieldLabel htmlFor="welcome-cta" className="text-sm font-medium">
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
              <Field>
                <FieldLabel className="text-sm font-medium">Layout style</FieldLabel>
                <Select
                  value={welcome.layout ?? 'simple'}
                  onValueChange={val => setLayout(val as 'simple' | 'split-image' | 'split-color')}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>
                      {(val: unknown) => {
                        const value = val as string;
                        if (value === 'simple') return 'Simple (Centered)';
                        if (value === 'split-image') return 'Split Screen (Image)';
                        if (value === 'split-color') return 'Split Screen (Color)';
                        return 'Select a layout';
                      }}
                    </SelectValue>
                    <Select.Icon />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="simple">Simple (Centered)</SelectItem>
                    <SelectItem value="split-image">Split Screen (Image)</SelectItem>
                    <SelectItem value="split-color">Split Screen (Color)</SelectItem>
                  </SelectContent>
                </Select>
              </Field>

              {welcome.layout === 'split-image' && (
                <ImageControls
                  disabled={uploading}
                  uploading={uploading}
                  imageUrl={welcomeExternalUrl ?? welcomeImageUrl ?? null}
                  localPreview={localPreview}
                  onUpload={handleUpload}
                  onRemove={handleRemove}
                />
              )}

              {welcome.layout === 'split-color' && (
                <div className="rounded-lg border border-border bg-muted/30 p-4 text-sm text-muted-foreground">
                  <p>
                    This layout uses your theme&apos;s primary color for the split screen
                    background. You can change this color in the <strong>Design</strong> tab.
                  </p>
                </div>
              )}
            </FieldGroup>
          ) : (
            <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50/70 p-6 text-center">
              <p className="text-sm text-gray-600">
                The welcome screen is currently disabled. Respondents will jump straight to the
                first question.
              </p>
              <Button className="mt-4" onClick={() => setEnabled(true)}>
                Enable welcome screen
              </Button>
            </div>
          )}
        </section>
      </div>
    </CanvasLayout>
  );
}
