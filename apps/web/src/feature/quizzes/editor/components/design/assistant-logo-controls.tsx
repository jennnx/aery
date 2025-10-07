import { useCallback, useEffect, useState } from 'react';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { useMutation, useQuery } from 'convex/react';
import { api } from '@aery/backend/_generated/api';
import type {
  QuizDraftPayload,
  QuizTheme,
  AssistantLogo,
  AssistantLogoType,
} from '@aery/types';
import { DEFAULT_QUIZ_THEME } from '@aery/types';
import type { Id } from '@aery/backend/_generated/dataModel';
import { useStorageUrl } from '@/hooks/use-storage-url';
import { toast } from '@aery/ui/components/sonner';
import { ImageUploader } from '@aery/ui/components/image-uploader';
import { processImageForUpload } from '@aery/ui/lib/image-processing';
import type { FileRejection } from 'react-dropzone';
import { Label } from '@aery/ui/components/label';
import { Input } from '@aery/ui/components/input';
import { Sparkles } from 'lucide-react';
import { useAuthState } from '@/hooks/use-auth-state';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@aery/ui/components/tabs';

const ACCEPTED_IMAGE_TYPES = {
  'image/png': ['.png'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/webp': ['.webp'],
} as const;

const MAX_SIZE_BYTES = 1 * 1024 * 1024; // 1 MB for assistant logo

export function AssistantLogoControls() {
  const draft = useQuizDraftStore(s => s.draft);
  const quizId = useQuizDraftStore(s => s.quizId);
  const setStatePatch = useQuizDraftStore(s => s.setStatePatch);
  const theme = useQuizDraftStore(s => s.draft?.C?.theme ?? DEFAULT_QUIZ_THEME);
  const { activeBusinessProfileId } = useAuthState();

  const generateUploadUrl = useMutation(api.uploads.generateUploadUrl);
  const currentConfig = draft?.C?.assistantLogo;
  const logoType = currentConfig?.type ?? 'sparkle';

  const businessProfile = useQuery(
    api.businessProfiles.queries.getBusinessProfileById,
    activeBusinessProfileId
      ? { businessProfileId: activeBusinessProfileId }
      : 'skip'
  );

  const currentStorageId = currentConfig?.imageStorageId;
  const currentLogoUrl = useStorageUrl(currentStorageId);

  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [initialsValue, setInitialsValue] = useState<string>(
    currentConfig?.initials ?? ''
  );

  const updateAssistantLogo = useCallback(
    (updates: Partial<AssistantLogo>) => {
      const theme: QuizTheme = draft?.C?.theme ?? DEFAULT_QUIZ_THEME;
      const current = draft?.C?.assistantLogo ?? { type: 'sparkle' };
      const nextAssistantLogo: AssistantLogo = { ...current, ...updates };
      const nextC: QuizDraftPayload['C'] = {
        ...(draft?.C ?? { theme }),
        theme,
        assistantLogo: nextAssistantLogo,
      };
      setStatePatch({ C: nextC });
    },
    [draft?.C, setStatePatch]
  );

  // Sync initials with business profile name when switching to initials mode
  useEffect(() => {
    if (
      logoType === 'initials' &&
      !currentConfig?.initials &&
      businessProfile?.name
    ) {
      const defaultInitials = businessProfile.name
        .split(' ')
        .map(word => word[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
      setInitialsValue(defaultInitials);
      updateAssistantLogo({ initials: defaultInitials });
    }
  }, [
    logoType,
    businessProfile?.name,
    currentConfig?.initials,
    updateAssistantLogo,
  ]);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleTypeChange = useCallback(
    (type: AssistantLogoType) => {
      updateAssistantLogo({ type });
    },
    [updateAssistantLogo]
  );

  const handleInitialsChange = useCallback(
    (value: string) => {
      const sanitized = value.slice(0, 2).toUpperCase();
      setInitialsValue(sanitized);
      updateAssistantLogo({ initials: sanitized });
    },
    [updateAssistantLogo]
  );

  const handleUpload = useCallback(
    async (file: File) => {
      if (!quizId) return;
      if (file.size > MAX_SIZE_BYTES) {
        setError('Assistant logo must be under 1 MB.');
        toast.error('Assistant logo must be under 1 MB.');
        return;
      }
      setIsUploading(true);
      setError(null);
      try {
        const processed = await processImageForUpload(file, {
          preset: 'logo',
          outputMimeType: 'image/webp',
          convertToOutputType: true,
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
        const json = (await res.json()) as { storageId?: string };
        const storageId = json.storageId as Id<'_storage'> | undefined;
        if (!storageId) {
          throw new Error('Upload succeeded but no storageId returned');
        }

        const objectUrl = URL.createObjectURL(uploadFile);
        setPreviewUrl(prev => {
          if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
          return objectUrl;
        });

        updateAssistantLogo({ type: 'image', imageStorageId: storageId });
        toast.success('Assistant logo uploaded successfully!');
      } catch {
        setError('Upload failed. Please try again.');
        toast.error('Upload failed. Please try again.');
      } finally {
        setIsUploading(false);
      }
    },
    [quizId, generateUploadUrl, updateAssistantLogo]
  );

  const handleRejected = useCallback((rejections: FileRejection[]) => {
    if (rejections.length === 0) return;
    setError('Assistant logo must be PNG, JPG, or WebP under 1 MB.');
    toast.error('Assistant logo must be PNG, JPG, or WebP under 1 MB.');
  }, []);

  const handleRemove = useCallback(async () => {
    if (!quizId) return;
    try {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
      setPreviewUrl(null);
      updateAssistantLogo({ type: 'sparkle', imageStorageId: undefined });
      toast.success('Assistant logo removed.');
    } catch {
      toast.error('Failed to remove assistant logo.');
    }
  }, [quizId, updateAssistantLogo, previewUrl]);

  const displayUrl = previewUrl ?? currentLogoUrl;

  return (
    <div className="space-y-4">
      <Tabs
        value={logoType}
        onValueChange={v => handleTypeChange(v as AssistantLogoType)}
      >
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="sparkle" className="text-xs">
            <Sparkles className="mr-1.5 h-3.5 w-3.5" />
            Sparkle
          </TabsTrigger>
          <TabsTrigger value="initials" className="text-xs">
            Initials
          </TabsTrigger>
          <TabsTrigger value="image" className="text-xs">
            Image
          </TabsTrigger>
          <TabsTrigger value="none" className="text-xs">
            None
          </TabsTrigger>
        </TabsList>

        <TabsContent value="sparkle" className="mt-4">
          <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center gap-3">
              <div
                className="ring-border flex h-10 w-10 items-center justify-center rounded-full shadow-sm ring-1"
                style={{
                  backgroundColor: theme.primaryColor,
                  color: theme.primaryForegroundColor ?? '#ffffff',
                }}
              >
                <Sparkles className="h-5 w-5" strokeWidth={2} />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-700">
                  Sparkle Icon
                </p>
                <p className="text-xs text-slate-500">
                  Default assistant avatar
                </p>
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="initials" className="mt-4 space-y-3">
          <div className="space-y-2">
            <Label
              htmlFor="initials-input"
              className="text-sm font-medium text-slate-700"
            >
              Initials (max 2 letters)
            </Label>
            <Input
              id="initials-input"
              type="text"
              maxLength={2}
              value={initialsValue}
              onChange={e => handleInitialsChange(e.target.value)}
              placeholder="AB"
              className="w-24 text-center font-semibold uppercase"
            />
          </div>
          {initialsValue && (
            <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center gap-3">
                <div
                  className="ring-border flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold shadow-sm ring-1"
                  style={{
                    backgroundColor: theme.primaryColor,
                    color: theme.primaryForegroundColor ?? '#ffffff',
                  }}
                >
                  {initialsValue.toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-700">Preview</p>
                  <p className="text-xs text-slate-500">
                    Shown in assistant messages
                  </p>
                </div>
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="image" className="mt-4">
          <div className="max-w-xs space-y-3">
            <Label className="text-sm font-medium text-slate-700">
              Upload Image
            </Label>
            <ImageUploader
              id="assistant-logo"
              remoteUrl={displayUrl}
              onSelect={handleUpload}
              onRemove={displayUrl ? handleRemove : undefined}
              disabled={isUploading}
              uploading={isUploading}
              accept={ACCEPTED_IMAGE_TYPES}
              maxSizeBytes={MAX_SIZE_BYTES}
              aspectRatioClassName="aspect-square"
              placeholder={
                <div className="flex flex-col items-center gap-2 px-4 text-center">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-200 text-slate-500">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-sm font-medium">
                      {isUploading ? 'Uploading…' : 'Drop image here'}
                    </span>
                    <span className="mt-1 block text-[11px] text-slate-500">
                      or click to browse
                    </span>
                  </div>
                </div>
              }
              helpText={
                error ? (
                  <span className="text-[11px] text-rose-600">{error}</span>
                ) : (
                  'PNG, JPG, or WebP · up to 1 MB · Crops to square'
                )
              }
              removeLabel={null}
              onRejected={handleRejected}
              errorFormatter={() =>
                'Assistant logo must be PNG, JPG, or WebP under 1 MB.'
              }
            />
          </div>
        </TabsContent>

        <TabsContent value="none" className="mt-4">
          <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm text-slate-600">
              No avatar will be shown in assistant messages.
            </p>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
