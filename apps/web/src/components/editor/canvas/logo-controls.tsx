import { useCallback, useEffect, useState } from 'react';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import { useMutation } from 'convex/react';
import { api } from '@aery/backend/_generated/api';
import { useDropzone } from 'react-dropzone';
import type { QuizDraftPayload, QuizTheme } from '@aery/types';
import { DEFAULT_QUIZ_THEME } from '@aery/types';
import { useAuthState } from '@/hooks/use-auth-state';
import type { Id } from '@aery/backend/_generated/dataModel';

export function LogoControls() {
  const draft = useQuizDraftStore(s => s.draft);
  const quizId = useQuizDraftStore(s => s.quizId);
  const setStatePatch = useQuizDraftStore(s => s.setStatePatch);

  const generateUploadUrl = useMutation(api.uploads.generateUploadUrl);
  const setQuizLogo = useMutation(api.quizzes.mutations.setQuizLogo);
  const clearQuizLogo = useMutation(api.quizzes.mutations.clearQuizLogo);
  const { activeBusinessProfile } = useAuthState();
  const profileLogoUrl = activeBusinessProfile?.logoUrl ?? null;
  const currentLogoUrl = draft?.C?.logoUrl ?? '';
  const currentStorageId = draft?.C?.logoStorageId ?? '';

  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // Cleanup object URL on unmount
  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleUpload = useCallback(
    async (file: File) => {
      if (!file || !quizId) return;
      if (file.size > 2_000_000) return;
      setIsUploading(true);
      try {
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

        await setQuizLogo({ quizId, storageId });

        const objectUrl = URL.createObjectURL(file);
        setPreviewUrl(prev => {
          if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
          return objectUrl;
        });
        const theme: QuizTheme = draft?.C?.theme ?? DEFAULT_QUIZ_THEME;
        const nextC: QuizDraftPayload['C'] = {
          ...(draft?.C ?? { theme }),
          theme,
          logoStorageId: storageId,
        };
        delete nextC.logoUrl;
        setStatePatch({ C: nextC });
      } finally {
        setIsUploading(false);
      }
    },
    [draft?.C, generateUploadUrl, quizId, setQuizLogo, setStatePatch]
  );

  const onDrop = useCallback(
    async (acceptedFiles: Array<File>) => {
      const file = acceptedFiles[0];
      if (!file) return;
      if (file.size > 2_000_000) return;
      await handleUpload(file);
    },
    [handleUpload]
  );

  const { getRootProps, getInputProps, isDragActive, fileRejections } =
    useDropzone({
      onDrop,
      accept: {
        'image/png': ['.png'],
        'image/jpeg': ['.jpg', '.jpeg'],
        'image/webp': ['.webp'],
        'image/svg+xml': ['.svg'],
      },
      maxSize: 2_000_000,
      multiple: false,
      disabled: isUploading,
    });

  const onUseBusinessProfile = async () => {
    if (!quizId || !profileLogoUrl) return;
    await setQuizLogo({ quizId, url: profileLogoUrl });
    const theme: QuizTheme = draft?.C?.theme ?? DEFAULT_QUIZ_THEME;
    const nextC: QuizDraftPayload['C'] = {
      ...(draft?.C ?? { theme }),
      theme,
      logoUrl: profileLogoUrl,
    };
    delete nextC.logoStorageId;
    setStatePatch({ C: nextC });
  };

  return (
    <div className="rounded-md border p-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {(previewUrl ?? currentLogoUrl) ? (
            <div
              className="h-10 w-10 rounded bg-contain bg-center bg-no-repeat ring-1 ring-gray-200"
              style={{
                backgroundImage: `url(${previewUrl ?? currentLogoUrl})`,
              }}
              aria-label="Logo preview"
            />
          ) : (
            <div className="h-10 w-10 rounded bg-gray-100 ring-1 ring-gray-200" />
          )}
          <div className="min-w-0">
            <div className="text-sm font-medium">Quiz logo</div>
            <div className="text-muted-foreground truncate text-xs">
              {currentLogoUrl || 'No logo set'}
            </div>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {currentLogoUrl ? (
            <button
              type="button"
              className="text-xs text-red-600 underline"
              onClick={async () => {
                if (!quizId) return;
                // If current logo came from business profile URL, do not delete the blob
                const cameFromProfile = Boolean(
                  profileLogoUrl && currentLogoUrl === profileLogoUrl
                );
                await clearQuizLogo({
                  quizId,
                  deleteBlob: !cameFromProfile && Boolean(currentStorageId),
                });
                const theme: QuizTheme = draft?.C?.theme ?? DEFAULT_QUIZ_THEME;
                const nextC: QuizDraftPayload['C'] = {
                  ...(draft?.C ?? { theme }),
                  theme,
                };
                delete nextC.logoUrl;
                delete nextC.logoStorageId;
                setStatePatch({ C: nextC });
                if (previewUrl && previewUrl.startsWith('blob:')) {
                  URL.revokeObjectURL(previewUrl);
                }
                setPreviewUrl(null);
              }}
            >
              Remove
            </button>
          ) : null}
          <div className="min-w-[180px]">
            <label className="text-xs font-medium">Upload</label>
            <div
              {...getRootProps({
                className:
                  'mt-1 flex h-9 cursor-pointer items-center justify-center rounded border border-dashed text-xs ' +
                  (isDragActive
                    ? 'border-primary bg-primary/5'
                    : 'border-gray-300 hover:bg-gray-50'),
              })}
            >
              <input {...getInputProps()} />
              {isUploading
                ? 'Uploading…'
                : isDragActive
                  ? 'Drop file here'
                  : 'Drag & drop or click'}
            </div>
            {fileRejections && fileRejections.length > 0 ? (
              <div className="text-[10px] text-red-600">
                File must be an image under 2MB
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {profileLogoUrl ? (
        <div className="mt-3 flex items-center justify-between gap-3">
          <button
            type="button"
            className="text-primary text-xs underline"
            onClick={async () => {
              await onUseBusinessProfile();
              if (previewUrl && previewUrl.startsWith('blob:')) {
                URL.revokeObjectURL(previewUrl);
              }
              setPreviewUrl(null);
            }}
          >
            Use business profile logo
          </button>
          <div />
        </div>
      ) : null}
    </div>
  );
}
