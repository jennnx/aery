import { describe, it, expect } from 'vitest';
import { formatJsonPath } from '../src/validators/format-json-path';

describe('formatJsonPath', () => {
  it('uses dot for identifiers and brackets for indices', () => {
    expect(formatJsonPath(['users', 0, 'name'])).toBe('$.users[0].name');
  });

  it('formats empty path as $', () => {
    expect(formatJsonPath([])).toBe('$');
  });

  it('quotes non-identifier keys and escapes quotes/backslashes', () => {
    expect(formatJsonPath(['foo-bar'])).toBe("$['foo-bar']");
    expect(formatJsonPath(['0'])).toBe("$['0']");
    expect(formatJsonPath(['a.b'])).toBe("$['a.b']");
    expect(formatJsonPath(["has'quote"])).toBe("$['has\\'quote']");
    expect(formatJsonPath(['has\\backslash'])).toBe("$['has\\\\backslash']");
  });
});
