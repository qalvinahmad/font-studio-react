// ---------------------------------------------------------------------------
// Font Studio – Maxes (bounding‑box) utilities
// ---------------------------------------------------------------------------

import type { Maxes } from './types';

/** Return a Maxes with fully‑inverted bounds (use as accumulator). */
export function emptyMaxes(): Maxes {
  return { xmin: Infinity, xmax: -Infinity, ymin: Infinity, ymax: -Infinity };
}

/** Shallow clone a Maxes object. */
export function copyMaxes(m: Maxes): Maxes {
  return { xmin: m.xmin, xmax: m.xmax, ymin: m.ymin, ymax: m.ymax };
}

/** Return true when every bound is exactly 0. */
export function isAllZero(m: Maxes): boolean {
  return m.xmin === 0 && m.xmax === 0 && m.ymin === 0 && m.ymax === 0;
}

/** Round every bound to `precision` decimal places (default 1000). */
export function roundMaxes(m: Maxes, precision: number = 1000): Maxes {
  const p = precision;
  return {
    xmin: Math.round(m.xmin * p) / p,
    xmax: Math.round(m.xmax * p) / p,
    ymin: Math.round(m.ymin * p) / p,
    ymax: Math.round(m.ymax * p) / p,
  };
}

/**
 * Test whether two bounding boxes overlap.
 *
 * @param inclusive - when true, touching edges count as overlap (default false).
 */
export function maxesOverlap(m1: Maxes, m2: Maxes, inclusive?: boolean): boolean {
  if (inclusive) {
    return !(m1.xmin > m2.xmax || m2.xmin > m1.xmax || m1.ymin > m2.ymax || m2.ymin > m1.ymax);
  }
  return !(m1.xmin >= m2.xmax || m2.xmin >= m1.xmax || m1.ymin >= m2.ymax || m2.ymin >= m1.ymax);
}

/**
 * Merge `m2` into `m1`, expanding `m1` to encompass both boxes.
 * `m1` is mutated and returned for convenience.
 */
export function addMaxes(m1: Maxes, m2: Maxes): Maxes {
  if (m2.xmin < m1.xmin) m1.xmin = m2.xmin;
  if (m2.xmax > m1.xmax) m1.xmax = m2.xmax;
  if (m2.ymin < m1.ymin) m1.ymin = m2.ymin;
  if (m2.ymax > m1.ymax) m1.ymax = m2.ymax;
  return m1;
}

/**
 * Convert a Maxes to a plain `{ x, y, w, h }` rectangle.
 *
 * @param padding - optional uniform padding added on every side.
 */
export function makeBoxFromMaxes(maxes: Maxes, padding: number = 0): { x: number; y: number; w: number; h: number } {
  return {
    x: maxes.xmin - padding,
    y: maxes.ymin - padding,
    w: maxes.xmax - maxes.xmin + padding * 2,
    h: maxes.ymax - maxes.ymin + padding * 2,
  };
}

/** Deep equality check for two Maxes. */
export function maxesAreEqual(m1: Maxes, m2: Maxes): boolean {
  return m1.xmin === m2.xmin && m1.xmax === m2.xmax && m1.ymin === m2.ymin && m1.ymax === m2.ymax;
}
