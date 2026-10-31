import { describe, it, expect } from 'vitest';
import { formatCompact, formatEpochDate, formatEpochSeconds, formatNumber, formatPercent } from './format';

describe('format utils', () => {
  it('formatNumber renders a fixed-precision number and a dash for null/undefined/NaN', () => {
    expect(formatNumber(1234.5)).toBe('1,234.50');
    expect(formatNumber(null)).toBe('—');
    expect(formatNumber(undefined)).toBe('—');
    expect(formatNumber(NaN)).toBe('—');
  });

  it('formatCompact abbreviates large numbers (exact suffix is locale-dependent)', () => {
    const result = formatCompact(1_500_000);
    expect(result).not.toBe('—');
    expect(result.length).toBeLessThan(String(1_500_000).length);
    expect(formatCompact(null)).toBe('—');
  });

  it('formatPercent adds an explicit sign for positive values', () => {
    expect(formatPercent(1.5)).toBe('+1.50%');
    expect(formatPercent(-1.5)).toBe('-1.50%');
    expect(formatPercent(0)).toBe('0.00%');
    expect(formatPercent(null)).toBe('—');
  });

  it('formatEpochSeconds and formatEpochDate return a dash for falsy input', () => {
    expect(formatEpochSeconds(0)).toBe('—');
    expect(formatEpochSeconds(null)).toBe('—');
    expect(formatEpochDate(undefined)).toBe('—');
    expect(formatEpochSeconds(1700000000)).not.toBe('—');
  });
});
