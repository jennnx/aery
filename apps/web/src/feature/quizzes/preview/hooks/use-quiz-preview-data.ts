import { api } from '@aery/backend/_generated/api';
import { DEFAULT_QUIZ_THEME, validateDraftAsRelease } from '@aery/types';
import { useQuery } from 'convex/react';
import { useMemo } from 'react';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { useQuizId } from '@/feature/quizzes/editor/hooks/use-quiz-id';
import { useStorageUrl } from '@/hooks/use-storage-url';
import { getWelcomeImageSources } from '@/lib/quiz-welcome-utils';

export function useQuizPreviewData() {
  const quizId = useQuizId();
  const draft = useQuizDraftStore(s => s.draft);

  // Validate draft as release - re-runs when draft changes
  const validation = useMemo(() => {
    if (!draft) return null;
    return validateDraftAsRelease(draft);
  }, [draft]);

  // Extract validated payload or errors
  const payload = validation?.ok ? validation.payload : null;
  const validationErrors = validation?.ok === false ? validation.errors : null;

  // Work with validated payload only (not draft)
  const welcome = useMemo(() => {
    if (!payload)
      return {
        enabled: false,
        title: '',
        subtitle: '',
        ctaLabel: '',
        image: null,
        layout: 'simple' as const,
      };
    return payload.C.welcome;
  }, [payload]);

  const theme = payload?.C.theme ?? DEFAULT_QUIZ_THEME;
  const assistantLogo = payload?.C.assistantLogo;
  const assistantLogoStorageId =
    assistantLogo?.type === 'image' ? (assistantLogo.imageStorageId ?? null) : null;
  const businessLogo = payload?.C.businessLogo;
  const showProgress = payload?.C.showProgress ?? true;
  const displayAeryLogo = payload?.C.displayAeryLogo ?? true;
  const assistantLogoImageUrl = useStorageUrl(assistantLogoStorageId);
  const businessLogoImageUrl = useStorageUrl(
    businessLogo?.enabled && businessLogo?.imageStorageId ? businessLogo.imageStorageId : null
  );
  const welcomeImage = welcome.image ?? null;
  const { externalUrl: welcomeImageExternalUrl, storageId: welcomeImageStorageId } =
    getWelcomeImageSources(welcomeImage);
  const welcomeImageFromStorage = useStorageUrl(welcomeImageStorageId);
  const resolvedWelcomeImageUrl = welcomeImageExternalUrl ?? welcomeImageFromStorage ?? null;
  const questions = useMemo(() => payload?.Q ?? [], [payload]);

  const quizMeta = useQuery(api.quizzes.queries.getQuizMeta, { quizId });
  const previewUsageStatus = useQuery(api.billing.usage.domains.queries.getPreviewUsageStatus);

  return {
    quizId,
    payload,
    validationErrors,
    welcome,
    theme,
    assistantLogo,
    assistantLogoImageUrl,
    businessLogo,
    businessLogoImageUrl,
    showProgress,
    displayAeryLogo,
    resolvedWelcomeImageUrl,
    questions,
    quizMeta,
    previewUsageStatus,
  };
}
