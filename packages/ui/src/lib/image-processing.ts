import Pica from 'pica';

type PicaInstance = ReturnType<typeof Pica>;

export type ImageProcessingPreset =
  | 'question-single'
  | 'question-grid'
  | 'welcome'
  | 'logo'
  | 'default';

export interface ProcessImageOptions {
  preset?: ImageProcessingPreset;
  maxWidth?: number;
  maxHeight?: number;
  targetSizeMB?: number;
  outputMimeType?: 'image/jpeg' | 'image/png' | 'image/webp';
  convertToOutputType?: boolean;
}

export interface ProcessedImageResult {
  file: File;
  width: number | null;
  height: number | null;
  skipped?: boolean;
  reason?: string;
}

interface ResolvedOptions {
  maxWidth: number;
  maxHeight: number;
  targetSizeBytes: number;
  outputMimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  convertToOutputType: boolean;
}

interface ImageProcessorDependencies {
  picaInstance?: PicaInstance;
  loadImage?: (file: File) => Promise<HTMLImageElement>;
  createCanvas?: (width: number, height: number) => HTMLCanvasElement;
}

const DEFAULT_PICA: PicaInstance = Pica({ features: ['js', 'wasm', 'ww'] });

const BYTES_IN_MB = 1024 * 1024;
const VECTOR_TYPES = new Set(['image/svg+xml']);

const PRESET_DEFAULTS: Record<ImageProcessingPreset, ResolvedOptions> = {
  default: {
    maxWidth: 1600,
    maxHeight: 1600,
    targetSizeBytes: 1.25 * BYTES_IN_MB,
    outputMimeType: 'image/jpeg',
    convertToOutputType: true,
  },
  'question-single': {
    maxWidth: 1600,
    maxHeight: 1600,
    targetSizeBytes: 1.25 * BYTES_IN_MB,
    outputMimeType: 'image/jpeg',
    convertToOutputType: true,
  },
  'question-grid': {
    maxWidth: 900,
    maxHeight: 900,
    targetSizeBytes: 0.9 * BYTES_IN_MB,
    outputMimeType: 'image/jpeg',
    convertToOutputType: true,
  },
  welcome: {
    maxWidth: 1920,
    maxHeight: 1080,
    targetSizeBytes: 1.5 * BYTES_IN_MB,
    outputMimeType: 'image/jpeg',
    convertToOutputType: true,
  },
  logo: {
    maxWidth: 800,
    maxHeight: 800,
    targetSizeBytes: 0.6 * BYTES_IN_MB,
    outputMimeType: 'image/png',
    convertToOutputType: false,
  },
};

export const IMAGE_UPLOAD_PRESETS = PRESET_DEFAULTS;

export function resolveImageProcessingOptions(options: ProcessImageOptions): ResolvedOptions {
  const preset = options.preset ?? 'default';
  const defaults = PRESET_DEFAULTS[preset];
  const maxWidth = options.maxWidth ?? defaults.maxWidth;
  const maxHeight = options.maxHeight ?? defaults.maxHeight;
  const convertToOutputType = options.convertToOutputType ?? defaults.convertToOutputType;
  const outputMimeType = options.outputMimeType ?? defaults.outputMimeType;
  const targetSizeBytes = Math.round(
    (options.targetSizeMB ?? defaults.targetSizeBytes / BYTES_IN_MB) * BYTES_IN_MB
  );

  return {
    maxWidth,
    maxHeight,
    convertToOutputType,
    outputMimeType,
    targetSizeBytes,
  };
}

export function calculateTargetDimensions({
  originalWidth,
  originalHeight,
  maxWidth,
  maxHeight,
}: {
  originalWidth: number;
  originalHeight: number;
  maxWidth: number;
  maxHeight: number;
}): { width: number; height: number } {
  if (originalWidth <= 0 || originalHeight <= 0) {
    return { width: maxWidth, height: maxHeight };
  }
  const widthScale = maxWidth / originalWidth;
  const heightScale = maxHeight / originalHeight;
  const scale = Math.min(widthScale, heightScale, 1);
  if (scale === 1) {
    return { width: originalWidth, height: originalHeight };
  }
  return {
    width: Math.max(1, Math.round(originalWidth * scale)),
    height: Math.max(1, Math.round(originalHeight * scale)),
  };
}

export function needsProcessing(file: File, maxSizeMb = 10): boolean {
  return file.size > maxSizeMb * BYTES_IN_MB;
}

const defaultDependencies: Required<ImageProcessorDependencies> = {
  picaInstance: DEFAULT_PICA,
  loadImage: defaultLoadImage,
  createCanvas: defaultCreateCanvas,
};

export async function processImageForUpload(
  file: File,
  options: ProcessImageOptions = {},
  dependencies: ImageProcessorDependencies = {}
): Promise<ProcessedImageResult> {
  const resolved = resolveImageProcessingOptions(options);

  if (VECTOR_TYPES.has(file.type)) {
    return {
      file,
      width: null,
      height: null,
      skipped: true,
      reason: 'vector-file-type',
    };
  }

  const { picaInstance, loadImage, createCanvas } = {
    ...defaultDependencies,
    ...dependencies,
  };

  const img = await loadImage(file);
  const { width: originalWidth, height: originalHeight } = img;

  const { width: targetWidth, height: targetHeight } = calculateTargetDimensions({
    originalWidth,
    originalHeight,
    maxWidth: resolved.maxWidth,
    maxHeight: resolved.maxHeight,
  });

  const sourceCanvas = createCanvas(originalWidth, originalHeight);
  const sourceCtx = sourceCanvas.getContext('2d');
  if (!sourceCtx) {
    throw new Error('Failed to acquire 2d context');
  }
  sourceCtx.drawImage(img, 0, 0);

  const targetCanvas = createCanvas(targetWidth, targetHeight);
  await picaInstance.resize(sourceCanvas, targetCanvas, {
    quality: 3,
    unsharpAmount: 80,
    unsharpRadius: 0.6,
    unsharpThreshold: 2,
  });

  if (!resolved.convertToOutputType && file.type === resolved.outputMimeType) {
    const blob = await picaInstance.toBlob(targetCanvas, resolved.outputMimeType);
    return {
      file: new File([blob], file.name, { type: resolved.outputMimeType }),
      width: targetWidth,
      height: targetHeight,
    };
  }

  let minQuality = 0.5;
  let maxQuality = 0.95;
  let currentQuality = 0.9;
  let blob = await picaInstance.toBlob(targetCanvas, resolved.outputMimeType, currentQuality);

  if (resolved.outputMimeType !== 'image/jpeg') {
    // Non-JPEG encoders typically ignore quality; skip binary search.
    const processedFile = new File([blob], adjustFileName(file, resolved.outputMimeType), {
      type: resolved.outputMimeType,
    });
    return {
      file: processedFile,
      width: targetWidth,
      height: targetHeight,
    };
  }

  while (blob.size > resolved.targetSizeBytes && maxQuality - minQuality > 0.04) {
    currentQuality = (minQuality + maxQuality) / 2;
    blob = await picaInstance.toBlob(targetCanvas, resolved.outputMimeType, currentQuality);
    if (blob.size > resolved.targetSizeBytes) {
      maxQuality = currentQuality;
    } else {
      minQuality = currentQuality;
    }
  }

  const processedFile = new File([blob], adjustFileName(file, resolved.outputMimeType), {
    type: resolved.outputMimeType,
  });

  return {
    file: processedFile,
    width: targetWidth,
    height: targetHeight,
  };
}

function adjustFileName(file: File, mimeType: string): string {
  const extension = mimeType.split('/')[1] ?? 'jpg';
  if (!file.name.includes('.')) {
    return `${file.name}.${extension}`;
  }
  return file.name.replace(/\.[^.]+$/, `.${extension}`);
}

function defaultLoadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      resolve(img);
      URL.revokeObjectURL(objectUrl);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to load image'));
    };
    img.src = objectUrl;
  });
}

function defaultCreateCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function rewriteStorageUrlForCdn(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    const isConvexHost = parsed.hostname.endsWith('.convex.cloud');
    const isStoragePath = parsed.pathname.startsWith('/api/storage/');
    if (isConvexHost && isStoragePath) {
      return `/_image?u=${encodeURIComponent(url)}`;
    }
    return url;
  } catch {
    return url;
  }
}
