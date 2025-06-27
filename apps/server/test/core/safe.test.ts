import assert from 'node:assert';
import { describe, expect, it } from 'vitest';
import { ValidationError } from '../../src/core/infrastructure/errors';
import { safe } from '../../src/core/infrastructure/safe';

describe('safe', () => {
  it('should handle successful synchronous functions with arguments', () => {
    const add = (a: number, b: number) => a + b;
    const [ok, result] = safe(() => add(5, 3));

    assert(ok);
    expect(result).toBe(8);
  });

  it('should handle successful asynchronous functions with arguments', async () => {
    const authenticate = async (username: string, _password: string) => {
      return { id: 1, username, token: 'abc123' };
    };
    const [ok, result] = await safe(authenticate('user', 'pass'));

    assert(ok);
    expect(result).toEqual({ id: 1, username: 'user', token: 'abc123' });
  });

  it('should handle errors in sync functions', () => {
    const divide = (a: number, b: number) => {
      if (b === 0) throw new ValidationError('Division by zero');
      return a / b;
    };
    const [ok, result] = safe(() => divide(10, 0));

    assert(!ok);
    expect(result.message).toBe('Division by zero');
  });

  it('should handle errors in async functions', async () => {
    const authenticate = async (username: string, password: string) => {
      if (password === 'wrong')
        throw new ValidationError('Invalid credentials');
      return { id: 1, username };
    };
    const [ok, result] = await safe(authenticate('user', 'wrong'));

    assert(!ok);
    expect(result.message).toBe('Invalid credentials');
  });

  it('should preserve this context', () => {
    class Calculator {
      multiplier = 10;

      multiply(value: number) {
        return value * this.multiplier;
      }
    }

    const calc = new Calculator();

    const [ok, result] = safe(() => calc.multiply(5));

    assert(ok);
    expect(result).toBe(50); // 5 * 10
  });
});
