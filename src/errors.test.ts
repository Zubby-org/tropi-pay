import { describe, expect, it } from 'vitest';
import {
  TropiPayAPIError,
  TropiPayConnectionError,
  TropiPayError,
  TropiPaySignatureVerificationError,
  TropiPayValidationError,
} from './core/errors';
import { TropiPayError as LegacyTropiPayError } from './errors';
import { TropiPayError as PublicTropiPayError } from './index';

describe('error consolidation', () => {
  it('exposes a single TropiPayError identity from every entry point', () => {
    expect(LegacyTropiPayError).toBe(PublicTropiPayError);
    expect(TropiPayError).toBe(PublicTropiPayError);
  });

  it('every SDK error subclass is instanceof the publicly exported TropiPayError', () => {
    const instances: unknown[] = [
      new TropiPayAPIError('api error', { status: 500 }),
      new TropiPayConnectionError(),
      new TropiPayValidationError('invalid'),
      new TropiPaySignatureVerificationError('bad signature'),
    ];
    for (const instance of instances) {
      expect(instance).toBeInstanceOf(PublicTropiPayError);
    }
  });
});
