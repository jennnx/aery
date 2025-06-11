import { describe, it, expect, beforeEach } from 'vitest';
import { BusinessProfileService } from '../business-profile.service';
import { createMockBindings } from '$/../test/helpers';
import type { AppBindings } from '$/core/types';

describe('BusinessProfileService', () => {
  let service: BusinessProfileService;
  let bindings: AppBindings;

  beforeEach(() => {
    bindings = createMockBindings();
    service = new BusinessProfileService(bindings.prisma, bindings.logger);
  });

  it('should create a business-profile', async () => {
    // TODO: Implement test
    console.log(service);
    expect(true).toBe(true);
  });
});
