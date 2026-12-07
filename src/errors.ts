/**
 * Backwards-compatible re-export of the canonical error module.
 *
 * All SDK errors live in `./core/errors`; this module re-exports them so
 * existing imports keep working and `instanceof TropiPayError` behaves
 * identically no matter which path consumers import from.
 */
export {
  TropiPayAPIError,
  TropiPayConnectionError,
  TropiPayError,
  TropiPaySignatureVerificationError,
  TropiPayValidationError,
} from './core/errors';
