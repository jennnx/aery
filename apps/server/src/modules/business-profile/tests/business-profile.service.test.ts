import { createMockBindings } from '$/../test/helpers';
import type { AppBindings } from '$/core/app/types';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BusinessProfileService } from '../business-profile.service';

describe('BusinessProfileService', () => {
  let service: BusinessProfileService;
  let bindings: AppBindings;

  beforeEach(() => {
    bindings = createMockBindings();
    service = new BusinessProfileService(
      bindings.prisma,
      bindings.logger,
      bindings.redis
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should create a business-profile', async () => {
    // TODO: Implement test
    console.log(service);
    expect(true).toBe(true);
  });

  describe('verifyUrl', () => {
    it('should return valid for a 200 status', async () => {
      vi.spyOn(global, 'fetch').mockResolvedValue(
        new Response(null, { status: 200 })
      );

      const result = await BusinessProfileService.verifyUrl(
        'https://example.com'
      );
      expect(result).toEqual({ valid: true });
    });

    it('should return valid for a 302 status', async () => {
      vi.spyOn(global, 'fetch').mockResolvedValue(
        new Response(null, { status: 302 })
      );

      const result = await BusinessProfileService.verifyUrl(
        'https://example.com'
      );
      expect(result).toEqual({ valid: true });
    });

    it('should return invalid for a 404 status', async () => {
      vi.spyOn(global, 'fetch').mockResolvedValue(
        new Response(null, { status: 404 })
      );

      const result = await BusinessProfileService.verifyUrl(
        'https://example.com/not-found'
      );
      expect(result).toEqual({ valid: false, error: 'HTTP Status 404' });
    });

    it('should return invalid for a 500 status', async () => {
      vi.spyOn(global, 'fetch').mockResolvedValue(
        new Response(null, { status: 500 })
      );

      const result = await BusinessProfileService.verifyUrl(
        'https://example.com/server-error'
      );
      expect(result).toEqual({ valid: false, error: 'HTTP Status 500' });
    });

    it('should return invalid for a fetch error', async () => {
      const errorMessage = 'fetch failed';
      vi.spyOn(global, 'fetch').mockRejectedValue(new Error(errorMessage));

      const result = await BusinessProfileService.verifyUrl(
        'https://non-existent-domain.com'
      );
      expect(result).toEqual({ valid: false, error: errorMessage });
    });
  });
});
