// ---------------------------------------------------------------------------
// Font Studio – Utility functions
// ---------------------------------------------------------------------------

import type { CoordData, Maxes } from './types';

// ---------------------------------------------------------------------------
// Math / precision
// ---------------------------------------------------------------------------

/** Round `num` to `dec` decimal places. */
export function round(num: number, dec: number = 1000): number {
  if (typeof num !== 'number' || isNaN(num)) return 0;
  return Math.round(num * dec) / dec;
}

/** Sanitize floating‑point noise – strip trailing zeros that cause display issues. */
export function numSan(num: number): number {
  if (typeof num !== 'number' || isNaN(num)) return 0;
  return parseFloat(num.toFixed(4));
}

// ---------------------------------------------------------------------------
// Type checks
// ---------------------------------------------------------------------------

/**
 * Truthy check that treats `0` and `false` as valid values (i.e. truthy).
 * Returns `false` only for `undefined`, `null`, and empty string.
 */
export function isval(val: unknown): boolean {
  return val !== undefined && val !== null && val !== '';
}

// ---------------------------------------------------------------------------
// Cloning
// ---------------------------------------------------------------------------

/**
 * Deep clone an object, skipping keys that would cause circular references
 * (e.g. `parentpath`) or cached computed values (`_cache`, `maxes`).
 */
export function clone<T>(obj: T, skipKeys?: string[]): T {
  const defaults = ['parentpath', '_cache', 'maxes'];
  const skip = new Set(skipKeys ?? defaults);

  function _clone(o: unknown): unknown {
    if (o === null || typeof o !== 'object') return o;
    if (Array.isArray(o)) return o.map(_clone);

    const result: Record<string, unknown> = {};
    for (const key of Object.keys(o as Record<string, unknown>)) {
      if (skip.has(key)) continue;
      result[key] = _clone((o as Record<string, unknown>)[key]);
    }
    return result;
  }

  return _clone(obj) as T;
}

// ---------------------------------------------------------------------------
// ID generation
// ---------------------------------------------------------------------------

/**
 * Generate a unique key within `obj` that doesn't already exist.
 * `base` is the prefix; a numeric suffix is appended.
 */
export function generateNewID(obj: Record<string, unknown>, base: string): string {
  let id = base;
  let counter = 1;
  while (Object.prototype.hasOwnProperty.call(obj, id)) {
    id = `${base}${counter}`;
    counter++;
  }
  return id;
}

/** Return the number of own enumerable keys on an object. */
export function getLength(obj: Record<string, unknown>): number {
  return Object.keys(obj).length;
}

// ---------------------------------------------------------------------------
// Colour helpers
// ---------------------------------------------------------------------------

export interface RGBA {
  r: number;
  g: number;
  b: number;
  a: number;
}

/** Parse a CSS colour string (`#rgb`, `#rrggbb`, `#rrggbbaa`, or `rgba(…)`) to RGBA. */
export function parseColorString(c: string): RGBA {
  if (!c) return { r: 0, g: 0, b: 0, a: 1 };

  // Handle rgba() / rgb()
  const rgbMatch = c.match(
    /rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(?:,\s*([0-9.]+))?\s*\)/,
  );
  if (rgbMatch) {
    return {
      r: parseInt(rgbMatch[1], 10),
      g: parseInt(rgbMatch[2], 10),
      b: parseInt(rgbMatch[3], 10),
      a: rgbMatch[4] !== undefined ? parseFloat(rgbMatch[4]) : 1,
    };
  }

  // Handle hex
  let hex = c.replace('#', '');
  if (hex.length === 3) {
    hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
  }
  if (hex.length === 6) {
    return {
      r: parseInt(hex.substring(0, 2), 16),
      g: parseInt(hex.substring(2, 4), 16),
      b: parseInt(hex.substring(4, 6), 16),
      a: 1,
    };
  }
  if (hex.length === 8) {
    return {
      r: parseInt(hex.substring(0, 2), 16),
      g: parseInt(hex.substring(2, 4), 16),
      b: parseInt(hex.substring(4, 6), 16),
      a: parseInt(hex.substring(6, 8), 16) / 255,
    };
  }

  return { r: 0, g: 0, b: 0, a: 1 };
}

/** Lighten (positive percent) or darken (negative percent) a colour. */
export function shiftColor(c: RGBA, percent: number, lighter: boolean): RGBA {
  const shift = (v: number): number => {
    const delta = Math.round((255 - v) * (percent / 100));
    return lighter ? v + delta : v - delta;
  };

  return {
    r: Math.min(255, Math.max(0, shift(c.r))),
    g: Math.min(255, Math.max(0, shift(c.g))),
    b: Math.min(255, Math.max(0, shift(c.b))),
    a: c.a,
  };
}

/** Convert a 0–100 transparency value to 0–1 alpha. */
export function transparencyToAlpha(transparency: number): number {
  return 1 - transparency / 100;
}

// ---------------------------------------------------------------------------
// Angle conversion
// ---------------------------------------------------------------------------

/** Degrees → radians. */
export function rad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** Radians → degrees. */
export function deg(radians: number): number {
  return (radians * 180) / Math.PI;
}

// ---------------------------------------------------------------------------
// Geometry helpers
// ---------------------------------------------------------------------------

/** atan2 angle (radians) between two CoordData points. */
export function calculateAngle(h: CoordData, p: CoordData): number {
  return Math.atan2(h.y - p.y, h.x - p.x);
}

/** Euclidean distance between two CoordData points. */
export function calculateLength(h: CoordData, p: CoordData): number {
  const dx = h.x - p.x;
  const dy = h.y - p.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Rotate a CoordData point around an optional centre.
 *
 * @returns new { x, y } – does not mutate the original.
 */
export function rotate(
  coord: CoordData,
  deltaRad: number,
  about?: CoordData,
  snap?: boolean,
): { x: number; y: number } {
  if (deltaRad === 0) return { x: coord.x, y: coord.y };

  const cx = about?.x ?? 0;
  const cy = about?.y ?? 0;

  const dx = coord.x - cx;
  const dy = coord.y - cy;

  const cos = Math.cos(deltaRad);
  const sin = Math.sin(deltaRad);

  let nx = dx * cos - dy * sin + cx;
  let ny = dx * sin + dy * cos + cy;

  if (snap) {
    nx = Math.round(nx);
    ny = Math.round(ny);
  }

  return { x: nx, y: ny };
}

// ---------------------------------------------------------------------------
// Bounding‑box helpers
// ---------------------------------------------------------------------------

/** Compute the overall bounding box that contains all Maxes in the array. */
export function getOverallMaxes(maxarr: Maxes[]): Maxes {
  const m: Maxes = { xmin: Infinity, xmax: -Infinity, ymin: Infinity, ymax: -Infinity };
  for (const item of maxarr) {
    if (item.xmin < m.xmin) m.xmin = item.xmin;
    if (item.xmax > m.xmax) m.xmax = item.xmax;
    if (item.ymin < m.ymin) m.ymin = item.ymin;
    if (item.ymax > m.ymax) m.ymax = item.ymax;
  }
  return m;
}

/** Return a Maxes value representing "nothing" (inverted bounds). */
export function makeUIMins(): Maxes {
  return { xmin: -10000, xmax: 10000, ymin: -10000, ymax: 10000 };
}

// ---------------------------------------------------------------------------
// File / UI stubs
// ---------------------------------------------------------------------------

/**
 * Trigger a browser download for the supplied buffer.
 */
export function saveFile(fname: string, buffer: ArrayBuffer | string, ftype: string): void {
  const blob =
    typeof buffer === 'string'
      ? new Blob([buffer], { type: ftype })
      : new Blob([buffer], { type: ftype });

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fname;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Show a temporary toast notification.
 * Currently a stub that logs to console – wire up your favourite toast lib.
 */
export function showToast(message: string, duration: number = 3000): void {
  console.log(`[Toast] ${message} (${duration}ms)`);
}

/**
 * Open a modal / dialog by id.
 * Stub – integrate with your dialog state manager.
 */
export function openDialog(id: string): void {
  console.log(`[Dialog] open: ${id}`);
}

/**
 * Close a modal / dialog by id.
 * Stub – integrate with your dialog state manager.
 */
export function closeDialog(id: string): void {
  console.log(`[Dialog] close: ${id}`);
}

export function coordsAreEqual(c1: CoordData, c2: CoordData, threshold: number = 0.5): boolean {
  return Math.abs(c1.x - c2.x) < threshold && Math.abs(c1.y - c2.y) < threshold;
}

export function duplicates(value: unknown, index: number, self: unknown[]): boolean {
  return self.indexOf(value) === index;
}
