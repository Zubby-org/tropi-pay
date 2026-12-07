import { describe, expect, it } from 'vitest';
import { TropiPayError, TropiPayValidationError } from './errors';
import { generateIdempotencyKey, validateIdempotencyKey } from './idempotency';

describe('validateIdempotencyKey', () => {
  it('returns the key when it is valid', () => {
    expect(validateIdempotencyKey('abc-123_XYZ.9')).toBe('abc-123_XYZ.9');
  });

  it('throws TropiPayValidationError with a code for an invalid key', () => {
    try {
      validateIdempotencyKey('not valid!');
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(TropiPayValidationError);
      expect(error).toBeInstanceOf(TropiPayError);
      expect((error as TropiPayValidationError).code).toBe('invalid_idempotency_key');
    }
  });

  it('throws for an empty key', () => {
    expect(() => validateIdempotencyKey('')).toThrow(TropiPayValidationError);
  });
});

describe('generateIdempotencyKey', () => {
  it('generates a key that passes validation', () => {
    expect(validateIdempotencyKey(generateIdempotencyKey())).toBeTruthy();
  });
});
