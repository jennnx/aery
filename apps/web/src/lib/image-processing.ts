import Pica from 'pica';

const pica = Pica({ features: ['js', 'wasm', 'ww'] });

export interface ProcessImageOptions {
  role: 'single' | 'grid';
  targetSizeMB?: number;
  maxWidth?: number;
  maxHeight?: number;
}

export interface ProcessedImageResult {
  file: File;
  width: number;
  height: number;
}

/**
 * Process an image for upload:
 * - Resize to reasonable dimensions
 * - Compress to target file size (~1MB)
 * - Maintain aspect ratio for single images
 * - For grid images, caller should crop to square first
 */
export async function processImageForUpload(
  file: File,
  options: ProcessImageOptions
): Promise<ProcessedImageResult> {
  const {
    role,
    targetSizeMB = 1,
    maxWidth = role === 'single' ? 1600 : 800,
    maxHeight = role === 'single' ? 1600 : 800,
  } = options;

  // Load image
  const img = await loadImage(file);
  const { width: origWidth, height: origHeight } = img;

  // Calculate target dimensions
  let targetWidth = origWidth;
  let targetHeight = origHeight;

  // Downscale if needed
  const scale = Math.min(
    maxWidth / origWidth,
    maxHeight / origHeight,
    1 // Never upscale
  );

  if (scale < 1) {
    targetWidth = Math.round(origWidth * scale);
    targetHeight = Math.round(origHeight * scale);
  }

  // Create canvas and resize
  const sourceCanvas = createCanvas(origWidth, origHeight);
  const sourceCtx = sourceCanvas.getContext('2d');
  if (!sourceCtx) throw new Error('Could not get 2d context');
  sourceCtx.drawImage(img, 0, 0);

  const targetCanvas = createCanvas(targetWidth, targetHeight);
  await pica.resize(sourceCanvas, targetCanvas, {
    quality: 3, // High quality
    unsharpAmount: 80,
    unsharpRadius: 0.6,
    unsharpThreshold: 2,
  });

  // Convert to blob and compress to target size
  let quality = 0.9;
  let blob: Blob | null = null;
  const targetBytes = targetSizeMB * 1024 * 1024;

  // Binary search for optimal quality
  let minQuality = 0.5;
  let maxQuality = 0.95;

  while (maxQuality - minQuality > 0.05) {
    quality = (minQuality + maxQuality) / 2;
    blob = await pica.toBlob(targetCanvas, 'image/jpeg', quality);

    if (blob.size > targetBytes) {
      maxQuality = quality;
    } else {
      minQuality = quality;
    }
  }

  const processedFile = new File(
    // Blob is guaranteed to exist after the binary search loop
    [blob!],
    file.name.replace(/\.[^.]+$/, '.jpg'),
    {
      type: 'image/jpeg',
    }
  );

  return {
    file: processedFile,
    width: targetWidth,
    height: targetHeight,
  };
}

/**
 * Load an image from a File
 */
function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectURL = URL.createObjectURL(file);

    img.onload = () => {
      resolve(img);
      URL.revokeObjectURL(objectURL);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectURL);
      reject(new Error('Failed to load image'));
    };
    img.src = objectURL;
  });
}

/**
 * Create an offscreen canvas
 */
function createCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

/**
 * Estimate if an image needs processing
 */
export function needsProcessing(file: File, maxSizeMB: number = 10): boolean {
  return file.size > maxSizeMB * 1024 * 1024;
}
