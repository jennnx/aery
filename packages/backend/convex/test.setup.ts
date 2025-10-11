/// <reference types="vite/client" />

/**
 * Test setup for convex-test
 *
 * This file provides a helper to create convex test instances.
 * The modules glob is relative to this file (at convex root), ensuring it can find
 * both the _generated directory and all Convex function modules.
 */

import { convexTest } from 'convex-test';
import schema from './schema';

const modules = import.meta.glob('./**/*.{ts,js}');

/**
 * Create a fresh convex test instance for use in tests
 *
 * @example
 * const t = getConvexTest();
 * const result = await t.query(api.myFunction, { arg: 'value' });
 */
export function getConvexTest() {
  return convexTest(schema, modules);
}
