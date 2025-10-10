// This file REQUIRES Node.js runtime ("use node") because:
// - Sharp library uses native C++ bindings for image processing
// - Buffer is needed for binary data manipulation
// This file must only be imported by other action files with "use node"
'use node';

import { v } from 'convex/values';
// Import sharp as default export for external package compatibility
import sharpDefault from 'sharp';
import type { Id } from '../_generated/dataModel';
import { action } from '../_generated/server';

const sharp = sharpDefault;

/**
 * Process an uploaded image to create WebP variants
 * Called by client after an image is uploaded to storage
 * Returns URLs to the processed variants
 */
export const processImageVariants = action({
  args: {
    storageId: v.id('_storage'),
    role: v.union(v.literal('single'), v.literal('grid')),
  },
  returns: v.object({
    medium: v.string(),
    large: v.string(),
  }),
  handler: async (ctx, args) => {
    const { storageId, role } = args;

    // Fetch the original image from storage
    const imageBlob = await ctx.storage.get(storageId);
    if (!imageBlob) {
      throw new Error('Image not found in storage');
    }

    // Convert blob to buffer for Sharp
    const buffer = Buffer.from(await imageBlob.arrayBuffer());

    // Process based on role
    if (role === 'single') {
      return await processSingleImage(ctx, buffer);
    }
    return await processGridImage(ctx, buffer);
  },
});

/**
 * Process a single image (preserve aspect ratio)
 * Creates medium (640px) and large (1080px) variants
 */
async function processSingleImage(
  ctx: {
    storage: {
      store: (blob: Blob) => Promise<Id<'_storage'>>;
      getUrl: (storageId: Id<'_storage'>) => Promise<string | null>;
    };
  },
  buffer: Buffer
): Promise<{ medium: string; large: string }> {
  // Get image metadata
  const metadata = await sharp(buffer).metadata();
  const originalWidth = metadata.width ?? 1080;

  // Medium variant (640px width, maintain aspect ratio, don't upscale)
  const mediumWidth = Math.min(640, originalWidth);
  const mediumBuffer = await sharp(buffer)
    .rotate() // Auto-rotate based on EXIF
    .resize(mediumWidth, undefined, {
      fit: 'inside',
      withoutEnlargement: true,
    })
    .webp({ quality: 85 })
    .toBuffer();

  // Large variant (1080px width, maintain aspect ratio, don't upscale)
  const largeWidth = Math.min(1080, originalWidth);
  const largeBuffer = await sharp(buffer)
    .rotate()
    .resize(largeWidth, undefined, {
      fit: 'inside',
      withoutEnlargement: true,
    })
    .webp({ quality: 85 })
    .toBuffer();

  // Store variants
  const mediumBlob = new Blob([mediumBuffer], { type: 'image/webp' });
  const largeBlob = new Blob([largeBuffer], { type: 'image/webp' });

  const mediumId = await ctx.storage.store(mediumBlob);
  const largeId = await ctx.storage.store(largeBlob);

  // Get URLs
  const mediumUrl = await ctx.storage.getUrl(mediumId);
  const largeUrl = await ctx.storage.getUrl(largeId);

  if (!(mediumUrl && largeUrl)) {
    throw new Error('Failed to get URLs for processed images');
  }

  return { medium: mediumUrl, large: largeUrl };
}

/**
 * Process a grid image (square crop with cover fit)
 * Creates medium (320x320) and large (560x560) square variants
 */
async function processGridImage(
  ctx: {
    storage: {
      store: (blob: Blob) => Promise<Id<'_storage'>>;
      getUrl: (storageId: Id<'_storage'>) => Promise<string | null>;
    };
  },
  buffer: Buffer
): Promise<{ medium: string; large: string }> {
  // Get image metadata
  const metadata = await sharp(buffer).metadata();
  const originalSize = Math.min(metadata.width ?? 560, metadata.height ?? 560);

  // Medium variant (320x320 square, don't upscale)
  const mediumSize = Math.min(320, originalSize);
  const mediumBuffer = await sharp(buffer)
    .rotate() // Auto-rotate based on EXIF
    .resize(mediumSize, mediumSize, {
      fit: 'cover',
      position: 'attention', // Use attention/entropy for smart cropping
      withoutEnlargement: true,
    })
    .webp({ quality: 85 })
    .toBuffer();

  // Large variant (560x560 square, don't upscale)
  const largeSize = Math.min(560, originalSize);
  const largeBuffer = await sharp(buffer)
    .rotate()
    .resize(largeSize, largeSize, {
      fit: 'cover',
      position: 'attention',
      withoutEnlargement: true,
    })
    .webp({ quality: 85 })
    .toBuffer();

  // Store variants
  const mediumBlob = new Blob([mediumBuffer], { type: 'image/webp' });
  const largeBlob = new Blob([largeBuffer], { type: 'image/webp' });

  const mediumId = await ctx.storage.store(mediumBlob);
  const largeId = await ctx.storage.store(largeBlob);

  // Get URLs
  const mediumUrl = await ctx.storage.getUrl(mediumId);
  const largeUrl = await ctx.storage.getUrl(largeId);

  if (!(mediumUrl && largeUrl)) {
    throw new Error('Failed to get URLs for processed images');
  }

  return { medium: mediumUrl, large: largeUrl };
}
