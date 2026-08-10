/** Small deterministic-easing helpers shared by the About page's scroll-driven graph. */

/** Cheap string hash — deterministic per-id "random" offsets without a seeded RNG dependency. */
export function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}

export function clamp(v: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, v));
}

/** Overshoot-then-settle easing, used for a node's entrance. */
export function easeOutBack(x: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2;
}

/** No-overshoot settle, used when a node hands off between two anchors. */
export function easeOutCubic(x: number): number {
  return 1 - (1 - x) ** 3;
}

/** A symmetric 0→1→0 bump over width `w` starting at `d`, used for a brief entrance pulse. */
export function bump(d: number, w: number): number {
  return d >= 0 && d <= w ? Math.sin((d / w) * Math.PI) : 0;
}

export interface DrawnLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  len: number;
  dashoffset: number;
}

/** Params for an SVG line animated in with stroke-dasharray/dashoffset. */
export function drawnLine(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  progress: number,
): DrawnLine {
  const len = Math.hypot(x2 - x1, y2 - y1) || 0.001;
  return { x1, y1, x2, y2, len, dashoffset: len * (1 - clamp(progress, 0, 1)) };
}

export function mixColor(hexA: string, hexB: string, t: number): string {
  const a = hexA.replace('#', '');
  const b = hexB.replace('#', '');
  const ar = parseInt(a.substring(0, 2), 16);
  const ag = parseInt(a.substring(2, 4), 16);
  const ab = parseInt(a.substring(4, 6), 16);
  const br = parseInt(b.substring(0, 2), 16);
  const bg = parseInt(b.substring(2, 4), 16);
  const bb = parseInt(b.substring(4, 6), 16);
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return `rgb(${r},${g},${bl})`;
}
