import { describe, it, expect } from 'vitest';
import { validateSubmissionResult } from '../src/index';

describe('validateSubmissionResult', () => {
  it('accepts minimal generated result', () => {
    const result = {
      renderedMarkdown: 'hello',
      genModel: 'gpt-xyz',
    };
    const res = validateSubmissionResult(result);
    expect(res.ok).toBe(true);
  });

  it('rejects when renderedMarkdown missing', () => {
    const result = {} as unknown;
    const res = validateSubmissionResult(result);
    expect(res.ok).toBe(false);
  });
});
