import { describe, expect, it } from 'vitest';
import { formatDate, isoDate } from '~/lib/date';

describe('formatDate', () => {
  it('formats in UTC so CI and local agree', () => {
    // 23:30 UTC would roll to the next day in some local zones.
    expect(formatDate(new Date('2026-03-01T23:30:00Z'))).toBe('1 March 2026');
  });
});

describe('isoDate', () => {
  it('returns a date-only ISO string', () => {
    expect(isoDate(new Date('2026-03-01T23:30:00Z'))).toBe('2026-03-01');
  });
});
