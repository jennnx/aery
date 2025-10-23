import { describe, expect, test } from 'vitest';
import { generateOptions } from './options';

describe('generateOptions', () => {
  test('generates correct number of options', () => {
    const options = generateOptions(3);
    expect(options).toHaveLength(3);
  });

  test('each option has id and label', () => {
    const options = generateOptions(4);

    for (const option of options) {
      expect(option).toHaveProperty('id');
      expect(option).toHaveProperty('label');
      expect(typeof option.id).toBe('string');
      expect(typeof option.label).toBe('string');
      expect(option.id.length).toBeGreaterThan(0);
      expect(option.label.length).toBeGreaterThan(0);
    }
  });

  test('generates unique IDs', () => {
    const options = generateOptions(5);
    const ids = options.map(opt => opt.id);
    const uniqueIds = new Set(ids);

    expect(uniqueIds.size).toBe(ids.length);
  });

  test('labels are realistic', () => {
    const options = generateOptions(3);

    for (const option of options) {
      // Should not be just "a" or "option1"
      expect(option.label.length).toBeGreaterThan(2);
      // Should have word characters
      expect(option.label).toMatch(/\w+/);
    }
  });

  test('works with minimum count (2)', () => {
    const options = generateOptions(2);
    expect(options).toHaveLength(2);
  });

  test('works with maximum count (5)', () => {
    const options = generateOptions(5);
    expect(options).toHaveLength(5);
  });
});
