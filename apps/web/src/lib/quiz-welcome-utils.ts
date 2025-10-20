import type { Id } from '@aery/backend/_generated/dataModel';
import type {
  QuizDraftPayload,
  WelcomeScreenConfig,
  WelcomeScreenImage,
  WelcomeScreenImageFit,
  WelcomeScreenLayout,
} from '@aery/types';
import { DEFAULT_WELCOME_IMAGE_FIT, DEFAULT_WELCOME_SCREEN } from '@aery/types';

const isLayout = (value: unknown): value is WelcomeScreenLayout =>
  value === 'full' || value === 'split';

const isImageFit = (value: unknown): value is WelcomeScreenImageFit =>
  value === 'cover' || value === 'contain';

export const isStorageId = (value: unknown): value is Id<'_storage'> => typeof value === 'string';

const isUrl = (value: unknown): value is string => {
  if (typeof value !== 'string') return false;
  try {
    // eslint-disable-next-line no-new
    new URL(value);
    return true;
  } catch {
    return false;
  }
};

function sanitizeImage(image: unknown): WelcomeScreenImage | null {
  if (!image || typeof image !== 'object') return null;
  const maybe = image as Partial<WelcomeScreenImage> & { storageId?: unknown; url?: unknown };
  const objectFit = isImageFit(maybe.objectFit) ? maybe.objectFit : DEFAULT_WELCOME_IMAGE_FIT;

  if (isStorageId(maybe.storageId)) {
    return {
      storageId: maybe.storageId,
      objectFit,
    } satisfies WelcomeScreenImage;
  }

  if (isUrl(maybe.url)) {
    return {
      url: maybe.url,
      objectFit,
    } satisfies WelcomeScreenImage;
  }

  return null;
}

export const isStorageWelcomeImage = (
  image: WelcomeScreenImage | null | undefined
): image is WelcomeScreenImage & { storageId: Id<'_storage'> } =>
  Boolean(image && 'storageId' in image);

export const isExternalWelcomeImage = (
  image: WelcomeScreenImage | null | undefined
): image is WelcomeScreenImage & { url: string } => Boolean(image && 'url' in image);

export function getWelcomeImageSources(image: WelcomeScreenImage | null | undefined): {
  externalUrl: string | null;
  storageId: Id<'_storage'> | null;
} {
  if (isExternalWelcomeImage(image)) {
    return { externalUrl: image.url, storageId: null };
  }
  if (isStorageWelcomeImage(image)) {
    return { externalUrl: null, storageId: image.storageId };
  }
  return { externalUrl: null, storageId: null };
}

export function getWelcomeConfig(draft: QuizDraftPayload | null): WelcomeScreenConfig {
  const raw = draft?.C?.welcome;
  if (!raw) {
    return {
      ...DEFAULT_WELCOME_SCREEN,
      subtitle: DEFAULT_WELCOME_SCREEN.subtitle ?? '',
    } satisfies WelcomeScreenConfig;
  }

  const layout = isLayout(raw.layout) ? raw.layout : DEFAULT_WELCOME_SCREEN.layout;
  const subtitle =
    typeof raw.subtitle === 'string' ? raw.subtitle : (DEFAULT_WELCOME_SCREEN.subtitle ?? '');

  const config: WelcomeScreenConfig = {
    enabled: Boolean(raw.enabled),
    layout,
    title: typeof raw.title === 'string' ? raw.title : DEFAULT_WELCOME_SCREEN.title,
    subtitle,
    ctaLabel: typeof raw.ctaLabel === 'string' ? raw.ctaLabel : DEFAULT_WELCOME_SCREEN.ctaLabel,
    image: sanitizeImage(raw.image),
  };

  return config;
}
