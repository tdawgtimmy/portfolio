import { describe, expect, it } from 'vitest';
import { bump, clamp, drawnLine, easeOutBack, hashString, mixColor } from '~/lib/aboutMath';

describe('hashString', () => {
  it('is deterministic for the same input', () => {
    expect(hashString('accenture')).toBe(hashString('accenture'));
  });

  it('differs across distinct inputs (no trivial collisions in this small set)', () => {
    const values = ['move', 'dish', 'ups', 'accenture', 'encontext'].map(hashString);
    expect(new Set(values).size).toBe(values.length);
  });
});

describe('clamp', () => {
  it('bounds a value to the given range', () => {
    expect(clamp(5, 0, 1)).toBe(1);
    expect(clamp(-5, 0, 1)).toBe(0);
    expect(clamp(0.5, 0, 1)).toBe(0.5);
  });
});

describe('easeOutBack', () => {
  it('reaches exactly 1 at the end of the range', () => {
    expect(easeOutBack(1)).toBeCloseTo(1);
  });
  it('starts at 0', () => {
    expect(easeOutBack(0)).toBeCloseTo(0);
  });
});

describe('bump', () => {
  it('is zero outside the window', () => {
    expect(bump(-1, 0.4)).toBe(0);
    expect(bump(0.5, 0.4)).toBe(0);
  });
  it('peaks near the middle of the window', () => {
    expect(bump(0.2, 0.4)).toBeCloseTo(1, 1);
  });
});

describe('drawnLine', () => {
  it('is fully drawn (dashoffset 0) at progress 1', () => {
    const line = drawnLine(0, 0, 10, 0, 1);
    expect(line.dashoffset).toBeCloseTo(0);
    expect(line.len).toBeCloseTo(10);
  });
  it('is fully hidden (dashoffset === len) at progress 0', () => {
    const line = drawnLine(0, 0, 10, 0, 0);
    expect(line.dashoffset).toBeCloseTo(line.len);
  });
});

describe('mixColor', () => {
  it('returns the first color at t=0 and the second at t=1', () => {
    expect(mixColor('#000000', '#ffffff', 0)).toBe('rgb(0,0,0)');
    expect(mixColor('#000000', '#ffffff', 1)).toBe('rgb(255,255,255)');
  });
});
