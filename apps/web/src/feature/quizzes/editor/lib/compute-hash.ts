/**
 * Compute a deterministic hash of a string using Web Crypto API
 * Returns hex-encoded SHA-256 hash
 *
 * This is the frontend equivalent of the backend computeHash function
 * in packages/backend/convex/quizzes/editor/lib.ts
 */
export async function computeHash(input: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const hash = await crypto.subtle.digest('SHA-256', data);

  const hashArray = Array.from(new Uint8Array(hash));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

  return hashHex;
}
