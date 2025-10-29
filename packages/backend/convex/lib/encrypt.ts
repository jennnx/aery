import { env } from './env';

/**
 * Encryption utilities for storing sensitive OAuth tokens.
 * Uses Web Crypto API (AES-GCM) which is available in Convex default runtime.
 *
 * Design:
 * - Derives encryption key from AUTH_SECRET using PBKDF2
 * - Uses AES-GCM authenticated encryption
 * - Generates random IV for each encryption operation
 * - Returns base64-encoded encrypted data and IV
 */

const ALGORITHM = 'AES-GCM';
const KEY_LENGTH = 256;
const IV_LENGTH = 12; // 96 bits recommended for AES-GCM

// Cache the derived key to avoid repeated PBKDF2 operations
let cachedKey: Awaited<ReturnType<typeof crypto.subtle.deriveKey>> | null = null;

/**
 * Derives an AES-GCM encryption key from AUTH_SECRET using PBKDF2.
 * The key is cached for performance.
 */
async function deriveKey(): Promise<Awaited<ReturnType<typeof crypto.subtle.deriveKey>>> {
  if (cachedKey) {
    return cachedKey;
  }

  const encoder = new TextEncoder();
  const secretData = encoder.encode(env.AUTH_SECRET);

  // Import the AUTH_SECRET as key material for PBKDF2
  const keyMaterial = await crypto.subtle.importKey('raw', secretData, 'PBKDF2', false, [
    'deriveBits',
    'deriveKey',
  ]);

  // Use a fixed salt for deterministic key derivation
  // Since AUTH_SECRET is already a secret, we don't need cryptographic randomness here
  const salt = encoder.encode('aery-oauth-token-encryption-v1');

  // Derive the actual encryption key
  const key = await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: ALGORITHM, length: KEY_LENGTH },
    false,
    ['encrypt', 'decrypt']
  );

  cachedKey = key;
  return key;
}

/**
 * Encrypts a plaintext string using AES-GCM.
 * Returns the encrypted data and IV, both base64-encoded.
 */
export async function encrypt(plaintext: string): Promise<{ encrypted: string; iv: string }> {
  const encoder = new TextEncoder();
  const data = encoder.encode(plaintext);

  const key = await deriveKey();

  // Generate random IV for this encryption
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));

  // Encrypt the data
  const encryptedBuffer = await crypto.subtle.encrypt(
    {
      name: ALGORITHM,
      iv,
    },
    key,
    data
  );

  // Convert to base64 for storage
  const encrypted = arrayBufferToBase64(encryptedBuffer);
  const ivBase64 = arrayBufferToBase64(iv);

  return { encrypted, iv: ivBase64 };
}

/**
 * Decrypts encrypted data using the provided IV.
 * Both encrypted and iv should be base64-encoded strings.
 */
export async function decrypt(encrypted: string, iv: string): Promise<string> {
  const key = await deriveKey();

  // Convert from base64
  const encryptedBuffer = base64ToArrayBuffer(encrypted);
  const ivBuffer = base64ToArrayBuffer(iv);

  // Decrypt the data
  const decryptedBuffer = await crypto.subtle.decrypt(
    {
      name: ALGORITHM,
      iv: ivBuffer,
    },
    key,
    encryptedBuffer
  );

  // Convert back to string
  const decoder = new TextDecoder();
  return decoder.decode(decryptedBuffer);
}

/**
 * Helper: Convert ArrayBuffer to base64 string
 */
function arrayBufferToBase64(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i] ?? 0);
  }
  return btoa(binary);
}

/**
 * Helper: Convert base64 string to ArrayBuffer
 */
function base64ToArrayBuffer(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i) ?? 0;
  }
  return bytes;
}
