import type {
  QuizDraftPayload,
  WelcomeScreenConfig,
  WelcomeScreenImage,
  WelcomeScreenImageFit,
  WelcomeScreenLayout,
} from '@aery/types';
import {
  DEFAULT_WELCOME_IMAGE_FIT,
  DEFAULT_WELCOME_SCREEN,
} from '@aery/types';
import type { Id } from '@aery/backend/_generated/dataModel';

const isLayout = (value: unknown): value is WelcomeScreenLayout =>
  value === 'full' || value === 'split';

const isImageFit = (value: unknown): value is WelcomeScreenImageFit =>
  value === 'cover' || value === 'contain';

const isStorageId = (value: unknown): value is Id<'_storage'> =>
  typeof value === 'string';

function sanitizeImage(image: unknown): WelcomeScreenImage | null {
  if (!image || typeof image !== 'object') return null;
  const maybe = image as Partial<WelcomeScreenImage> & { storageId?: unknown };
  const storageId = maybe.storageId;
  if (!isStorageId(storageId)) return null;
  const objectFit = isImageFit(maybe.objectFit)
    ? maybe.objectFit
    : DEFAULT_WELCOME_IMAGE_FIT;
  return {
    storageId,
    objectFit,
  } satisfies WelcomeScreenImage;
}

export function getWelcomeConfig(
  draft: QuizDraftPayload | null
): WelcomeScreenConfig {
  const raw = draft?.C?.welcome;
  if (!raw) {
    return {
      ...DEFAULT_WELCOME_SCREEN,
      subtitle: DEFAULT_WELCOME_SCREEN.subtitle ?? '',
    } satisfies WelcomeScreenConfig;
  }

  const layout = isLayout(raw.layout)
    ? raw.layout
    : DEFAULT_WELCOME_SCREEN.layout;
  const subtitle =
    typeof raw.subtitle === 'string'
      ? raw.subtitle
      : DEFAULT_WELCOME_SCREEN.subtitle ?? '';

  const config: WelcomeScreenConfig = {
    enabled: Boolean(raw.enabled),
    layout,
    title:
      typeof raw.title === 'string' ? raw.title : DEFAULT_WELCOME_SCREEN.title,
    subtitle,
    ctaLabel:
      typeof raw.ctaLabel === 'string'
        ? raw.ctaLabel
        : DEFAULT_WELCOME_SCREEN.ctaLabel,
    image: layout === 'split' ? sanitizeImage(raw.image) : null,
  };

  return config;
}
