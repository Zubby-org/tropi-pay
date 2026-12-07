import { describe, expect, it, vi } from 'vitest';
import {
  TropiPayAPIError,
  TropiPayAuthenticationError,
  TropiPayConflictError,
  TropiPayError,
  TropiPayInvalidRequestError,
  TropiPayNotFoundError,
  TropiPayPermissionError,
  TropiPayRateLimitError,
  TropiPayServerError,
  createApiError,
} from './errors';
import { HttpClient } from './http';

function errorFetch(status: number, headers: Record<string, string> = {}) {
  return vi.fn(
    async () =>
      new Response(JSON.stringify({ message: `err ${status}` }), {
        status,
        headers: { 'content-type': 'application/json', ...headers },
      }),
  ) as unknown as typeof fetch;
}

describe('createApiError', () => {
  const cases: Array<[number, new (...args: never[]) => TropiPayAPIError]> = [
    [401, TropiPayAuthenticationError],
    [403, TropiPayPermissionError],
    [404, TropiPayNotFoundError],
    [409, TropiPayConflictError],
    [400, TropiPayInvalidRequestError],
    [422, TropiPayInvalidRequestError],
    [429, TropiPayRateLimitError],
    [500, TropiPayServerError],
    [503, TropiPayServerError],
  ];

  it.each(cases)('maps status %i to %O', (status, Expected) => {
    const err = createApiError(status, { body: { message: `err ${status}` } });
    expect(err).toBeInstanceOf(Expected);
    expect(err).toBeInstanceOf(TropiPayAPIError);
    expect(err).toBeInstanceOf(TropiPayError);
    expect(err.status).toBe(status);
  });

  it('falls back to TropiPayAPIError for unmapped statuses', () => {
    const err = createApiError(418);
    expect(err.constructor).toBe(TropiPayAPIError);
    expect(err.status).toBe(418);
  });

  it('carries field errors on 422', () => {
    const err = createApiError(422, { body: { errors: [{ field: 'amount' }] } });
    expect(err).toBeInstanceOf(TropiPayInvalidRequestError);
    expect((err as TropiPayInvalidRequestError).fieldErrors).toEqual([{ field: 'amount' }]);
  });

  it('carries retryAfter on 429', () => {
    const err = createApiError(429, { retryAfter: 30 });
    expect(err).toBeInstanceOf(TropiPayRateLimitError);
    expect((err as TropiPayRateLimitError).retryAfter).toBe(30);
  });
});

describe('HttpClient typed errors', () => {
  it.each([
    [401, TropiPayAuthenticationError],
    [403, TropiPayPermissionError],
    [404, TropiPayNotFoundError],
    [409, TropiPayConflictError],
    [422, TropiPayInvalidRequestError],
    [429, TropiPayRateLimitError],
    [500, TropiPayServerError],
  ])('throws the typed error for status %i', async (status, Expected) => {
    const http = new HttpClient({ fetch: errorFetch(status, { 'retry-after': '5' }) });
    const error = await http.request({ path: '/payments' }).catch((e) => e);
    expect(error).toBeInstanceOf(Expected);
    expect((error as TropiPayAPIError).status).toBe(status);
  });

  it('exposes retryAfter from the Retry-After header on 429', async () => {
    const http = new HttpClient({ fetch: errorFetch(429, { 'retry-after': '12' }) });
    const error = await http.request({ path: '/payments' }).catch((e) => e);
    expect(error).toBeInstanceOf(TropiPayRateLimitError);
    expect((error as TropiPayRateLimitError).retryAfter).toBe(12);
  });
});
