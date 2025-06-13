import { createMockBindings } from '$/../test/helpers';
import type { AppBindings } from '$/core/types';
import { WorkOS } from '@workos-inc/node';
import { assert, beforeAll, describe, expect, it } from 'vitest';

describe.sequential('WorkOS', () => {
  let bindings: AppBindings;
  let workos: WorkOS;
  const testEmail = 'test@test.com';
  const testFirstName = 'Test';
  const testLastName = 'User';
  const testPassword = '178db09727$46dc79';
  let testUserId: string | undefined;

  beforeAll(() => {
    bindings = createMockBindings();
    workos = new WorkOS(bindings.env.WORKOS_API_KEY, {
      clientId: bindings.env.WORKOS_CLIENT_ID,
    });
  });

  it('should create a new user', async () => {
    const user = await workos.userManagement.createUser({
      email: testEmail,
      firstName: testFirstName,
      lastName: testLastName,
      password: testPassword,
    });

    expect(user).toBeDefined();
    expect(user.id).toBeDefined();
    testUserId = user.id;
    expect(user.email).toBe(testEmail);
  });

  it('should delete the created user', async context => {
    if (!testUserId) context.skip();
    assert(testUserId);
    const deleted = await workos.userManagement.deleteUser(testUserId);
    expect(deleted).toBeUndefined();
  });
});
