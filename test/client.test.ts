import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { inspect } from 'node:util';
import { TropiPay } from '../src/client';
import { TropiPayError } from '../src/core/errors';

describe('TropiPay API key authentication', () => {
  const originalEnv = process.env.TROPIPAY_API_KEY;

  beforeEach(() => {
    delete process.env.TROPIPAY_API_KEY;
  });

  afterEach(() => {
    if (originalEnv === undefined) {
      delete process.env.TROPIPAY_API_KEY;
    } else {
      process.env.TROPIPAY_API_KEY = originalEnv;
    }
    vi.restoreAllMocks();
  });

  it('accepts a valid test key and exposes test environment', () => {
    const client = new TropiPay({ apiKey: 'fp_test_1234567890' });
    expect(client.environment).toBe('test');
    expect(client.isTestMode).toBe(true);
  });

  it('accepts a valid live key and exposes live environment', () => {
    const client = new TropiPay({ apiKey: 'fp_live_1234567890' });
    expect(client.environment).toBe('live');
    expect(client.isTestMode).toBe(false);
  });

  it('throws a TropiPayError when the key is missing', () => {
    expect(() => new TropiPay({} as never)).toThrow(TropiPayError);
    expect(() => new TropiPay({} as never)).toThrow(/apiKey/i);
  });

  it('throws a TropiPayError when the key is malformed', () => {
    expect(() => new TropiPay({ apiKey: 'sk_test_123' })).toThrow(TropiPayError);
    expect(() => new TropiPay({ apiKey: 'fp_prod_123' })).toThrow(TropiPayError);
  });

  it('falls back to process.env.TROPIPAY_API_KEY in Node', () => {
    process.env.TROPIPAY_API_KEY = 'fp_test_from_env';
    const client = new TropiPay({} as never);
    expect(client.environment).toBe('test');
    expect(client.isTestMode).toBe(true);
  });

  it('sends Authorization: ApiKey <key> on every request', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const client = new TropiPay({ apiKey: 'fp_test_abc123' });
    await client.request({ method: 'GET', path: '/v1/ping' });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0]!;
    const headers = new Headers(init?.headers);
    expect(headers.get('authorization')).toBe('ApiKey fp_test_abc123');
  });

  it('does not leak the API key via JSON.stringify or util.inspect', () => {
    const client = new TropiPay({ apiKey: 'fp_live_supersecret' });

    expect(JSON.stringify(client)).not.toContain('fp_live_supersecret');
    expect(inspect(client)).not.toContain('fp_live_supersecret');
  });

  it('prefers the options key over TROPIPAY_API_KEY', () => {
    process.env.TROPIPAY_API_KEY = 'fp_test_from_env';
    const client = new TropiPay({ apiKey: 'fp_live_from_options' });
    expect(client.environment).toBe('live');
    expect(client.isTestMode).toBe(false);
  });

  it('falls back to the env key when the options key is an empty string', () => {
    process.env.TROPIPAY_API_KEY = 'fp_test_from_env';
    const client = new TropiPay({ apiKey: '' });
    expect(client.environment).toBe('test');
  });

  it('toString() and toJSON() never leak the key', () => {
    const client = new TropiPay({ apiKey: 'fp_live_supersecret' });

    expect(client.toString()).toBe("TropiPay { environment: 'live' }");
    expect(client.toString()).not.toContain('fp_live_supersecret');
    expect(JSON.stringify(client.toJSON())).not.toContain('fp_live_supersecret');
    expect(client.toJSON()).toEqual({ environment: 'live', isTestMode: false });
  });

  it('warns exactly once when a live key is used in a browser', () => {
    vi.stubGlobal('window', {});
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    try {
      new TropiPay({ apiKey: 'fp_live_browser_key' });
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('fp_live_'));
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('does not warn for test keys in a browser', () => {
    vi.stubGlobal('window', {});
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    try {
      new TropiPay({ apiKey: 'fp_test_browser_key' });
      expect(warn).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('TropiPay option validation', () => {
  const apiKey = 'fp_test_1234567890';

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([-1, 0, Number.NaN, Number.POSITIVE_INFINITY, '1000' as unknown as number])(
    'rejects an invalid timeout (%s)',
    (timeout) => {
      expect(() => new TropiPay({ apiKey, timeout })).toThrow(TropiPayError);
      expect(() => new TropiPay({ apiKey, timeout })).toThrow(/`timeout`/);
    },
  );

  it('accepts a positive timeout', () => {
    expect(new TropiPay({ apiKey, timeout: 5_000 }).http.timeout).toBe(5_000);
  });

  it.each([-1, 1.5, Number.NaN, '2' as unknown as number])(
    'rejects an invalid maxRetries (%s)',
    (maxRetries) => {
      expect(() => new TropiPay({ apiKey, maxRetries })).toThrow(TropiPayError);
      expect(() => new TropiPay({ apiKey, maxRetries })).toThrow(/`maxRetries`/);
    },
  );

  it('accepts maxRetries of 0', () => {
    expect(new TropiPay({ apiKey, maxRetries: 0 }).http.maxRetries).toBe(0);
  });

  it.each(['api.tropipay.io', 'localhost:3000', 'ftp://api.tropipay.io', ''])(
    'rejects a baseUrl without an http(s) protocol (%j)',
    (baseUrl) => {
      expect(() => new TropiPay({ apiKey, baseUrl })).toThrow(TropiPayError);
      expect(() => new TropiPay({ apiKey, baseUrl })).toThrow(/`baseUrl`/);
    },
  );

  it.each(['https://api.tropipay.io', 'http://localhost:3000/'])(
    'accepts a valid baseUrl (%s)',
    (baseUrl) => {
      expect(() => new TropiPay({ apiKey, baseUrl })).not.toThrow();
    },
  );

  it('rejects a non-function fetch option', () => {
    expect(() => new TropiPay({ apiKey, fetch: 'nope' as unknown as typeof fetch })).toThrow(
      /`fetch`/,
    );
  });

  it('throws a helpful error when no fetch implementation is available', () => {
    vi.stubGlobal('fetch', undefined);
    expect(() => new TropiPay({ apiKey })).toThrow(TropiPayError);
    expect(() => new TropiPay({ apiKey })).toThrow(/No `fetch` implementation found/);
  });

  it('uses options.fetch when the runtime has no global fetch', () => {
    vi.stubGlobal('fetch', undefined);
    const customFetch = vi.fn() as unknown as typeof fetch;
    expect(() => new TropiPay({ apiKey, fetch: customFetch })).not.toThrow();
  });
});
