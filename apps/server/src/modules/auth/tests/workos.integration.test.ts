import { createMockBindings } from '$/../test/helpers';
import type { AppBindings } from '$/core/app/types';
import { safe } from '$/core/infrastructure/safe';
import { WorkOS } from '@workos-inc/node';
import { assert, afterAll, beforeAll, describe, expect, it } from 'vitest';

describe.sequential('WorkOS', () => {
  let bindings: AppBindings;
  let workos: WorkOS;
  const testEmail = 'test@test.com';
  const testFirstName = 'Test';
  const testLastName = 'User';
  const testPassword = '178db09727$46dc79';
  let testUserId: string | undefined;
  const testExternalId = '00000000-0000-0000-0000-000000000000';

  beforeAll(async () => {
    bindings = createMockBindings();
    workos = new WorkOS(bindings.env.WORKOS_API_KEY, {
      clientId: bindings.env.WORKOS_CLIENT_ID,
    });

    // Delete test user if exists for some reason
    const [userOk, user] = await safe(
      workos.userManagement.getUserByExternalId(testExternalId)
    );
    if (userOk && user) {
      await safe(workos.userManagement.deleteUser(user.id));
    }
  });

  it('should create a new user', async () => {
    const user = await workos.userManagement.createUser({
      email: testEmail,
      firstName: testFirstName,
      lastName: testLastName,
      password: testPassword,
      externalId: testExternalId,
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

  afterAll(async () => {
    if (!testUserId) {
      const [userOk, user] = await safe(
        workos.userManagement.getUserByExternalId(testExternalId)
      );
      if (userOk && user) {
        testUserId = user.id;
      } else {
        // Already deleted, no further action needed
        return;
      }
    }
    await safe(workos.userManagement.deleteUser(testUserId));
  });
});
