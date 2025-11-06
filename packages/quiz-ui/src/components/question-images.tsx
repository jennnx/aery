import type { ImageVariant } from '@aery/types';
import { storageIdToImageUrl } from '@aery/ui/lib/image-processing';

export interface QuestionImagesProps {
  images: Array<ImageVariant> | undefined;
}

/**
 * Renders question images with responsive srcset for optimal loading
 * Supports both single images (preserve aspect ratio) and 2x2 grids (square)
 */
export function QuestionImages({ images }: QuestionImagesProps) {
  if (!images || images.length === 0) return null;

  // Determine layout mode based on the role of the first image
  const firstImage = images[0];
  const isGridLayout = firstImage?.role === 'grid';

  // Single image - preserve aspect ratio, cap height
  if (firstImage?.role === 'single' && firstImage.variants) {
    const { medium, large } = firstImage.variants;
    const mediumUrl = storageIdToImageUrl(medium);
    const largeUrl = storageIdToImageUrl(large);

    if (!mediumUrl || !largeUrl) return null;

    return (
      <div className="relative w-full" style={{ aspectRatio: '16 / 9' }}>
        <img
          className="absolute inset-0 h-full w-full rounded-xl object-contain"
          src={mediumUrl}
          srcSet={`${mediumUrl} 640w, ${largeUrl} 1080w`}
          sizes="(min-width: 720px) 538px, 80vw"
          alt=""
          loading="lazy"
          decoding="async"
        />
      </div>
    );
  }

  // 2x2 grid - always show 4 slots (with placeholders for empty/processing)
  if (isGridLayout) {
    // Create array of 4 slots, filling with existing images based on slotIndex
    const slots: Array<ImageVariant | null> = [null, null, null, null];
    images.forEach(img => {
      if (img.role === 'grid' && img.slotIndex !== undefined && img.slotIndex < 4) {
        slots[img.slotIndex] = img;
      }
    });

    return (
      <div className="rounded-xl bg-slate-50/50 p-1.5">
        <div className="grid grid-cols-2 gap-1.5">
          {slots.map((img, index) => {
            // If image has variants, render the actual image
            if (img?.variants) {
              const { medium, large } = img.variants;
              const mediumUrl = storageIdToImageUrl(medium);
              const largeUrl = storageIdToImageUrl(large);

              if (!mediumUrl || !largeUrl) {
                // Placeholder if URLs are invalid
                return (
                  <div
                    key={img.storageId}
                    className="aspect-square w-full rounded-md border border-slate-200/40 bg-slate-100"
                  />
                );
              }

              return (
                <img
                  key={img.storageId}
                  className="aspect-square w-full rounded-md border border-slate-200/60 object-cover shadow-sm"
                  src={mediumUrl}
                  srcSet={`${mediumUrl} 320w, ${largeUrl} 560w`}
                  sizes="(min-width: 720px) 267px, calc((80vw - 4px)/2)"
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
              );
            }

            // Placeholder with subtle gradient
            const gradients = [
              'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)',
              'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)',
              'linear-gradient(135deg, #e2e8f0 0%, #f1f5f9 100%)',
              'linear-gradient(135deg, #f1f5f9 0%, #f8fafc 100%)',
            ];

            return (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: Loading skeleton does not have data
                key={`placeholder-${index}`}
                className="aspect-square w-full rounded-md border border-slate-200/40"
                style={{
                  background: gradients[index],
                }}
              />
            );
          })}
        </div>
      </div>
    );
  }

  return null;
}
