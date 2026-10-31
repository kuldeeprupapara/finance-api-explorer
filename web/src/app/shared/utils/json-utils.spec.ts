import { describe, it, expect } from 'vitest';
import { jsonContains, redactSensitive } from './json-utils';

describe('redactSensitive', () => {
  it('redacts keys that look like crumb/cookie/token/secret/password/authorization', () => {
    const input = {
      symbol: 'AAPL',
      crumb: 'abc123',
      Cookie: 'session=xyz',
      accessToken: 'bearer-xyz',
      nested: { apiSecret: 'shh', password: 'hunter2', fine: 'keep-me' },
    };

    const result = redactSensitive(input) as Record<string, unknown>;

    expect(result['symbol']).toBe('AAPL');
    expect(result['crumb']).toBe('••••••••');
    expect(result['Cookie']).toBe('••••••••');
    expect(result['accessToken']).toBe('••••••••');
    const nested = result['nested'] as Record<string, unknown>;
    expect(nested['apiSecret']).toBe('••••••••');
    expect(nested['password']).toBe('••••••••');
    expect(nested['fine']).toBe('keep-me');
  });

  it('redacts sensitive keys inside arrays of objects', () => {
    const input = [{ token: 'a' }, { token: 'b', symbol: 'MSFT' }];
    const result = redactSensitive(input) as Array<Record<string, unknown>>;
    expect(result[0]['token']).toBe('••••••••');
    expect(result[1]['symbol']).toBe('MSFT');
  });

  it('leaves primitives and non-sensitive structures untouched', () => {
    expect(redactSensitive('hello')).toBe('hello');
    expect(redactSensitive(42)).toBe(42);
    expect(redactSensitive(null)).toBe(null);
  });
});

describe('jsonContains', () => {
  const data = { symbol: 'AAPL', nested: { exchange: 'NMS' }, list: [{ name: 'Apple Inc.' }] };

  it('is case-insensitive and matches keys or string values anywhere in the tree', () => {
    expect(jsonContains(data, 'aapl')).toBe(true);
    expect(jsonContains(data, 'EXCHANGE')).toBe(true);
    expect(jsonContains(data, 'apple inc')).toBe(true);
  });

  it('returns false when nothing matches', () => {
    expect(jsonContains(data, 'nonexistent')).toBe(false);
  });

  it('treats an empty search term as matching everything', () => {
    expect(jsonContains(data, '')).toBe(true);
  });
});
