/**
 * Base error for all TropiPay SDK errors.
 */
export class TropiPayError extends Error {
  /** Machine-readable error code, when the throw site provides one. */
  public readonly code?: string;

  constructor(message: string, options?: { code?: string }) {
    super(message);
    this.name = 'TropiPayError';
    this.code = options?.code;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/**
 * Thrown when client-side validation rejects parameters before any request
 * is made (e.g. malformed idempotency keys or invalid resource arguments).
 */
export class TropiPayValidationError extends TropiPayError {
  /** Machine-readable failure code, when available. */
  public readonly code?: string;

  constructor(message: string, options?: { code?: string }) {
    super(message, options);
    this.name = 'TropiPayValidationError';
    this.code = options?.code;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/**
 * Thrown when the SDK cannot reach the API (network failure, DNS error,
 * or a request that exceeded its configured timeout).
 */
export class TropiPayConnectionError extends TropiPayError {
  /** The underlying cause, when available (e.g. the original AbortError). */
  public readonly cause?: unknown;

  constructor(message = 'Failed to connect to the TropiPay API', cause?: unknown) {
    super(message);
    this.name = 'TropiPayConnectionError';
    this.cause = cause;
  }
}

/**
 * Thrown when a webhook signature is missing, malformed, or does not match
 * the expected HMAC digest for the provided secret(s).
 */
export class TropiPaySignatureVerificationError extends TropiPayError {
  constructor(message: string) {
    super(message);
    this.name = 'TropiPaySignatureVerificationError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/**
 * Thrown when the API responds with a non-2xx status code.
 */
export class TropiPayAPIError extends TropiPayError {
  public readonly status: number;
  public readonly requestId?: string;
  public readonly correlationId?: string;
  public readonly body?: unknown;

  constructor(
    message: string,
    options: {
      status: number;
      requestId?: string;
      correlationId?: string;
      body?: unknown;
    },
  ) {
    super(message);
    this.name = 'TropiPayAPIError';
    this.status = options.status;
    this.requestId = options.requestId;
    this.correlationId = options.correlationId;
    this.body = options.body;
  }
}


