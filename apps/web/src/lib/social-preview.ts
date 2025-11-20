import type { Id } from '@aery/backend/_generated/dataModel';
import type { QuizDraftPayload, QuizReleasePayload } from '@aery/types';
import { DEFAULT_SOCIAL_PREVIEW_IMAGE_PATH } from '@aery/types';

export type SocialPreviewImage =
  | { kind: 'storage'; storageId: Id<'_storage'> }
  | { kind: 'external'; url: string }
  | { kind: 'fallback'; url: string };

export function resolveSocialPreviewImage(
  payload: Pick<QuizDraftPayload | QuizReleasePayload, 'C'> | null
): SocialPreviewImage {
  const socialPreviewStorageId = payload?.C?.socialPreview?.ogImage?.storageId;
  if (socialPreviewStorageId) {
    return { kind: 'storage', storageId: socialPreviewStorageId } satisfies SocialPreviewImage;
  }

  const welcomeImage = payload?.C?.welcome?.image;
  if (welcomeImage) {
    if ('url' in welcomeImage && welcomeImage.url) {
      return { kind: 'external', url: welcomeImage.url } satisfies SocialPreviewImage;
    }
    if ('storageId' in welcomeImage && welcomeImage.storageId) {
      return { kind: 'storage', storageId: welcomeImage.storageId } satisfies SocialPreviewImage;
    }
  }

  const businessLogo = payload?.C?.businessLogo;
  if (businessLogo?.enabled && businessLogo.imageStorageId) {
    return { kind: 'storage', storageId: businessLogo.imageStorageId } satisfies SocialPreviewImage;
  }

  return { kind: 'fallback', url: DEFAULT_SOCIAL_PREVIEW_IMAGE_PATH } satisfies SocialPreviewImage;
}

export function resolveSocialPreviewCopy(
  payload: Pick<QuizDraftPayload | QuizReleasePayload, 'C'> | null,
  quizTitle: string
): { title: string; description: string } {
  const welcome = payload?.C?.welcome;
  const title =
    typeof welcome?.title === 'string' && welcome.title.trim().length > 0
      ? welcome.title
      : quizTitle;
  const description = typeof welcome?.subtitle === 'string' ? welcome.subtitle : '';
  return { title, description };
}
