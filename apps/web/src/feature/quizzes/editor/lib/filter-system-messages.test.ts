import { describe, expect, test } from 'vitest';
import {
  filterSystemMessages,
  hasSystemMessages,
  SYSTEM_MESSAGE_END,
  SYSTEM_MESSAGE_START,
} from './filter-system-messages';

describe('filterSystemMessages', () => {
  test('removes system message from text', () => {
    const message = `Hello\n\n${SYSTEM_MESSAGE_START}\nThis is a system update\n${SYSTEM_MESSAGE_END}`;
    const result = filterSystemMessages(message);

    expect(result).toBe('Hello');
    expect(result).not.toContain(SYSTEM_MESSAGE_START);
    expect(result).not.toContain(SYSTEM_MESSAGE_END);
    expect(result).not.toContain('system update');
  });

  test('removes multiple system messages', () => {
    const message = `First part\n\n${SYSTEM_MESSAGE_START}\nUpdate 1\n${SYSTEM_MESSAGE_END}\n\nMiddle part\n\n${SYSTEM_MESSAGE_START}\nUpdate 2\n${SYSTEM_MESSAGE_END}\n\nLast part`;
    const result = filterSystemMessages(message);

    expect(result).toBe('First part\n\nMiddle part\n\nLast part');
    expect(result).not.toContain(SYSTEM_MESSAGE_START);
    expect(result).not.toContain(SYSTEM_MESSAGE_END);
  });

  test('returns original text when no system messages present', () => {
    const message = 'Just a regular message';
    const result = filterSystemMessages(message);

    expect(result).toBe('Just a regular message');
  });

  test('handles message with only system content', () => {
    const message = `${SYSTEM_MESSAGE_START}\nOnly system content\n${SYSTEM_MESSAGE_END}`;
    const result = filterSystemMessages(message);

    expect(result).toBe('');
  });

  test('handles multiline system messages', () => {
    const message = `User message\n\n${SYSTEM_MESSAGE_START}\nLine 1\nLine 2\nLine 3\n${SYSTEM_MESSAGE_END}`;
    const result = filterSystemMessages(message);

    expect(result).toBe('User message');
    expect(result).not.toContain('Line 1');
    expect(result).not.toContain('Line 2');
    expect(result).not.toContain('Line 3');
  });

  test('cleans up excessive whitespace after removal', () => {
    const message = `Text 1\n\n\n${SYSTEM_MESSAGE_START}\nSystem\n${SYSTEM_MESSAGE_END}\n\n\nText 2`;
    const result = filterSystemMessages(message);

    expect(result).toBe('Text 1\n\nText 2');
    // Should not have more than 2 consecutive newlines
    expect(result).not.toMatch(/\n{3,}/);
  });

  test('trims leading and trailing whitespace', () => {
    const message = `   \n\nText content\n\n   `;
    const result = filterSystemMessages(message);

    expect(result).toBe('Text content');
  });

  test('handles empty string', () => {
    const result = filterSystemMessages('');

    expect(result).toBe('');
  });

  test('handles system message with special characters', () => {
    const message = `Message\n\n${SYSTEM_MESSAGE_START}\nUpdated: { "field": "value" }\n${SYSTEM_MESSAGE_END}`;
    const result = filterSystemMessages(message);

    expect(result).toBe('Message');
    expect(result).not.toContain('field');
    expect(result).not.toContain('value');
  });

  test('preserves user content formatting', () => {
    const message = `# Heading\n\n**Bold text**\n\n${SYSTEM_MESSAGE_START}\nSystem\n${SYSTEM_MESSAGE_END}\n\n- List item`;
    const result = filterSystemMessages(message);

    expect(result).toBe('# Heading\n\n**Bold text**\n\n- List item');
    expect(result).toContain('# Heading');
    expect(result).toContain('**Bold text**');
    expect(result).toContain('- List item');
  });
});

describe('hasSystemMessages', () => {
  test('returns true when system message is present', () => {
    const message = `Text\n${SYSTEM_MESSAGE_START}\nSystem\n${SYSTEM_MESSAGE_END}`;

    expect(hasSystemMessages(message)).toBe(true);
  });

  test('returns false when no system message is present', () => {
    const message = 'Just regular text';

    expect(hasSystemMessages(message)).toBe(false);
  });

  test('returns false when only start delimiter is present', () => {
    const message = `Text\n${SYSTEM_MESSAGE_START}\nIncomplete`;

    expect(hasSystemMessages(message)).toBe(false);
  });

  test('returns false when only end delimiter is present', () => {
    const message = `Text\nIncomplete\n${SYSTEM_MESSAGE_END}`;

    expect(hasSystemMessages(message)).toBe(false);
  });

  test('returns true for multiple system messages', () => {
    const message = `${SYSTEM_MESSAGE_START}\nFirst\n${SYSTEM_MESSAGE_END}\n${SYSTEM_MESSAGE_START}\nSecond\n${SYSTEM_MESSAGE_END}`;

    expect(hasSystemMessages(message)).toBe(true);
  });

  test('returns false for empty string', () => {
    expect(hasSystemMessages('')).toBe(false);
  });
});
