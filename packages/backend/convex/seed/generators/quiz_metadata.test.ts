import { describe, expect, test } from 'vitest';
import { generateQuizMetadata } from './quiz_metadata';

describe('generateQuizMetadata', () => {
  test('returns object with title, purpose, and slug', () => {
    const metadata = generateQuizMetadata();

    expect(metadata).toHaveProperty('title');
    expect(metadata).toHaveProperty('purpose');
    expect(metadata).toHaveProperty('slug');
  });

  test('title is a non-empty string', () => {
    const metadata = generateQuizMetadata();

    expect(typeof metadata.title).toBe('string');
    expect(metadata.title.length).toBeGreaterThan(0);
  });

  test('purpose is a non-empty string', () => {
    const metadata = generateQuizMetadata();

    expect(typeof metadata.purpose).toBe('string');
    expect(metadata.purpose.length).toBeGreaterThan(0);
  });

  test('slug is a valid URL-safe string', () => {
    const metadata = generateQuizMetadata();

    expect(typeof metadata.slug).toBe('string');
    expect(metadata.slug.length).toBeGreaterThan(0);
    // Slug should be lowercase, hyphens only, no spaces or special chars
    expect(metadata.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  test('title has reasonable length', () => {
    const metadata = generateQuizMetadata();

    // Quiz titles typically 20-80 characters
    expect(metadata.title.length).toBeGreaterThan(10);
    expect(metadata.title.length).toBeLessThan(100);
  });

  test('purpose has reasonable length', () => {
    const metadata = generateQuizMetadata();

    // Purpose should be a sentence or two
    expect(metadata.purpose.length).toBeGreaterThan(20);
    expect(metadata.purpose.length).toBeLessThan(300);
  });

  test('generates different metadata on multiple calls', () => {
    const metadata1 = generateQuizMetadata();
    const metadata2 = generateQuizMetadata();
    const metadata3 = generateQuizMetadata();

    // At least one field should differ (very high probability)
    const allIdentical =
      metadata1.title === metadata2.title &&
      metadata2.title === metadata3.title &&
      metadata1.purpose === metadata2.purpose &&
      metadata2.purpose === metadata3.purpose;

    expect(allIdentical).toBe(false);
  });

  test('slug is derived from title (lowercase and hyphenated)', () => {
    const metadata = generateQuizMetadata();

    // Convert title to expected slug format
    const expectedSlugPattern = metadata.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    // Slug should match title-derived pattern
    expect(metadata.slug).toBe(expectedSlugPattern);
  });
});
