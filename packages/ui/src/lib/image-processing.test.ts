import type Pica from 'pica';
import { describe, expect, it, vi } from 'vitest';
import {
  calculateTargetDimensions,
  processImageForUpload,
  resolveImageProcessingOptions,
  rewriteStorageUrlForCdn,
} from './image-processing';

class FakeCanvas {
  width = 0;
  height = 0;
  private ctx = {
    drawImage: vi.fn(),
  } as unknown as CanvasRenderingContext2D;

  getContext(_contextId: '2d') {
    return this.ctx;
  }
}

describe('image-processing', () => {
  it('resolves overrides on top of preset defaults', () => {
    const resolved = resolveImageProcessingOptions({
      preset: 'question-grid',
      maxWidth: 600,
      targetSizeMB: 0.5,
      convertToOutputType: false,
      outputMimeType: 'image/webp',
    });

    expect(resolved.maxWidth).toBe(600);
    expect(resolved.maxHeight).toBeGreaterThan(0);
    expect(resolved.targetSizeBytes).toBe(0.5 * 1024 * 1024);
    expect(resolved.outputMimeType).toBe('image/webp');
    expect(resolved.convertToOutputType).toBe(false);
  });

  it('calculates target dimensions without upscaling', () => {
    const dimensions = calculateTargetDimensions({
      originalWidth: 2000,
      originalHeight: 1000,
      maxWidth: 1200,
      maxHeight: 600,
    });

    expect(dimensions.width).toBe(1200);
    expect(dimensions.height).toBe(600);
  });

  it('rewrites Convex storage URLs to the CDN proxy path', () => {
    expect(
      rewriteStorageUrlForCdn('https://example.convex.cloud/api/storage/1234567890')
    ).toBe('/_image?u=https%3A%2F%2Fexample.convex.cloud%2Fapi%2Fstorage%2F1234567890');
    expect(rewriteStorageUrlForCdn(null)).toBeNull();
  });

  it('leaves external CDN URLs untouched', () => {
    const pexelsUrl = 'https://images.pexels.com/photos/12345/pexels-photo-12345.jpeg';
    expect(rewriteStorageUrlForCdn(pexelsUrl)).toBe(pexelsUrl);
  });

  it('processes images with injected dependencies', async () => {
    const resize = vi.fn().mockResolvedValue(undefined);
    const toBlob = vi.fn((_canvas: unknown, _type: string, quality?: number) =>
      Promise.resolve(
        new Blob([new Uint8Array([Math.floor((quality ?? 0.9) * 255)])], {
          type: 'image/jpeg',
        })
      )
    );

    const file = new File(['content'], 'source.png', { type: 'image/png' });

    const result = await processImageForUpload(
      file,
      { preset: 'question-single' },
      {
        picaInstance: {
          resize,
          toBlob,
        } as unknown as ReturnType<typeof Pica>,
        loadImage: vi.fn().mockResolvedValue({ width: 3000, height: 2000 } as HTMLImageElement),
        createCanvas: vi.fn(() => new FakeCanvas() as unknown as HTMLCanvasElement),
      }
    );

    expect(resize).toHaveBeenCalledTimes(1);
    expect(toBlob).toHaveBeenCalled();
    expect(result.file.type).toBe('image/jpeg');
    expect(result.width).toBe(1600);
    expect(result.height).toBe(1067);
  });
});
