// ---------------------------------------------------------------------------
// Font Studio – Segment class
// ---------------------------------------------------------------------------

import type { CoordData, Maxes } from './types';
import {
  round as _round,
  numSan,
  isval,
  coordsAreEqual,
  duplicates,
} from './functions';
import { maxesOverlap } from './maxes';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface SegmentData {
  p1x: number;
  p1y: number;
  p2x: number;
  p2y: number;
  p3x: number;
  p3y: number;
  p4x: number;
  p4y: number;
  line?: boolean | string;
  cache?: { length?: number | false };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function checkXbounds(bounds: Maxes, value: number): void {
  if (bounds.xmin > value) bounds.xmin = value;
  else if (bounds.xmax < value) bounds.xmax = value;
}

function checkYbounds(bounds: Maxes, value: number): void {
  if (bounds.ymin > value) bounds.ymin = value;
  else if (bounds.ymax < value) bounds.ymax = value;
}

function getBezierValue(
  t: number,
  p0: number,
  p1: number,
  p2: number,
  p3: number,
): number {
  const mt = 1 - t;
  return (
    mt * mt * mt * p0 +
    3 * mt * mt * t * p1 +
    3 * mt * t * t * p2 +
    t * t * t * p3
  );
}

function pointsAreCollinear(
  a: CoordData,
  b: CoordData,
  c: CoordData,
  precision: number = 3,
): boolean {
  const s1 = (b.x - a.x) * (c.y - a.y);
  const s2 = (c.x - a.x) * (b.y - a.y);
  return _round(s1, precision) === _round(s2, precision);
}

function segmentsAreEqual(
  s1: Segment,
  s2: Segment,
  threshold: number = 1,
): boolean {
  if (
    coordsAreEqual(s1.getCoord(1), s2.getCoord(1), threshold) &&
    coordsAreEqual(s1.getCoord(4), s2.getCoord(4), threshold)
  ) {
    if (s1.line && s2.line) return true;
    if (
      coordsAreEqual(s1.getCoord(2), s2.getCoord(2), threshold) &&
      coordsAreEqual(s1.getCoord(3), s2.getCoord(3), threshold)
    ) {
      return true;
    }
  }
  return false;
}

// ---------------------------------------------------------------------------
// Segment
// ---------------------------------------------------------------------------

export class Segment implements SegmentData {
  p1x: number;
  p1y: number;
  p2x: number;
  p2y: number;
  p3x: number;
  p3y: number;
  p4x: number;
  p4y: number;
  line: boolean | string;
  cache: { length: number | false };

  constructor(oa?: Partial<SegmentData>) {
    oa = oa || {};
    this.p1x = numSan(oa.p1x) || 0;
    this.p1y = numSan(oa.p1y) || 0;
    this.p2x = numSan(oa.p2x) || this.p1x || 0;
    this.p2y = numSan(oa.p2y) || this.p1y || 0;
    this.p3x = numSan(oa.p3x) || 0;
    this.p3y = numSan(oa.p3y) || 0;
    this.p4x = numSan(oa.p4x) || 0;
    this.p4y = numSan(oa.p4y) || 0;
    if (!oa.p3x) this.p3x = this.p4x;
    if (!oa.p3y) this.p3y = this.p4y;
    this.line = this.isLine();
    this.cache = { length: (oa.cache?.length as number | false) || false };
  }

  // -----------------------------------------------------------------------
  // Mutation helpers
  // -----------------------------------------------------------------------

  changed(): void {
    this.cache = { length: false };
    this.line = this.isLine();
  }

  // -----------------------------------------------------------------------
  // Clone
  // -----------------------------------------------------------------------

  clone(): Segment {
    return new Segment({
      p1x: this.p1x,
      p1y: this.p1y,
      p2x: this.p2x,
      p2y: this.p2y,
      p3x: this.p3x,
      p3y: this.p3y,
      p4x: this.p4x,
      p4y: this.p4y,
      cache: { length: this.cache.length },
    });
  }

  // -----------------------------------------------------------------------
  // Getters
  // -----------------------------------------------------------------------

  getCoord(pt: 1 | 2 | 3 | 4): CoordData {
    switch (pt) {
      case 1: return { x: this.p1x, y: this.p1y, xlock: false, ylock: false };
      case 2: return { x: this.p2x, y: this.p2y, xlock: false, ylock: false };
      case 3: return { x: this.p3x, y: this.p3y, xlock: false, ylock: false };
      case 4: return { x: this.p4x, y: this.p4y, xlock: false, ylock: false };
    }
  }

  getLength(): number {
    if (this.cache.length !== false) return this.cache.length;

    const a = Math.abs(this.p1x - this.p4x);
    const b = Math.abs(this.p1y - this.p4y);
    const c = Math.sqrt(a * a + b * b);

    if (this.line || c < 10) {
      this.cache.length = c;
      return c;
    }

    const s = this.splitAtTime(0.5);
    const re = s[0].getLength() + s[1].getLength();
    this.cache.length = re;
    return re;
  }

  getQuickLength(): number {
    const a = Math.abs(this.p1x - this.p4x);
    const b = Math.abs(this.p1y - this.p4y);
    return Math.sqrt(a * a + b * b);
  }

  getCoordFromSplit(t: number = 0.5): CoordData {
    const rs = 1 - t;
    const x12 = this.p1x * rs + this.p2x * t;
    const y12 = this.p1y * rs + this.p2y * t;
    const x23 = this.p2x * rs + this.p3x * t;
    const y23 = this.p2y * rs + this.p3y * t;
    const x34 = this.p3x * rs + this.p4x * t;
    const y34 = this.p3y * rs + this.p4y * t;
    const x123 = x12 * rs + x23 * t;
    const y123 = y12 * rs + y23 * t;
    const x234 = x23 * rs + x34 * t;
    const y234 = y23 * rs + y34 * t;
    return {
      x: x123 * rs + x234 * t,
      y: y123 * rs + y234 * t,
      xlock: false,
      ylock: false,
    };
  }

  getSplitFromCoord(
    coord: CoordData,
    threshold?: number,
  ): { split: number; distance: number; x: number; y: number } | false {
    const grains = this.getQuickLength() * 1000;
    let mindistance = 999999999;
    let re: { split: number; distance: number; x: number; y: number } | false = false;

    for (let t = 0; t < 1; t += 1 / grains) {
      const check = this.getCoordFromSplit(t);
      const d = Math.sqrt(
        (check.x - coord.x) ** 2 + (check.y - coord.y) ** 2,
      );
      if (d < mindistance) {
        mindistance = d;
        re = { split: t, distance: d, x: check.x, y: check.y };
        if (threshold !== undefined && re.distance < threshold) return re;
      }
    }

    return re;
  }

  // -----------------------------------------------------------------------
  // Bounding box
  // -----------------------------------------------------------------------

  getFastMaxes(): Maxes {
    return {
      xmin: Math.min(this.p1x, this.p2x, this.p3x, this.p4x),
      ymin: Math.min(this.p1y, this.p2y, this.p3y, this.p4y),
      xmax: Math.max(this.p1x, this.p2x, this.p3x, this.p4x),
      ymax: Math.max(this.p1y, this.p2y, this.p3y, this.p4y),
    };
  }

  getMaxes(): Maxes {
    const bounds: Maxes = {
      xmin: Math.min(this.p1x, this.p4x),
      ymin: Math.min(this.p1y, this.p4y),
      xmax: Math.max(this.p1x, this.p4x),
      ymax: Math.max(this.p1y, this.p4y),
    };

    if (this.line) return bounds;

    let d1x = this.p2x - this.p1x;
    let d1y = this.p2y - this.p1y;
    let d2x = this.p3x - this.p2x;
    let d2y = this.p3y - this.p2y;
    let d3x = this.p4x - this.p3x;
    let d3y = this.p4y - this.p3y;

    // X bounds
    if (
      this.p2x < bounds.xmin ||
      this.p2x > bounds.xmax ||
      this.p3x < bounds.xmin ||
      this.p3x > bounds.xmax
    ) {
      let dx2 = d2x;
      if (d1x + d3x !== 2 * dx2) dx2 += 0.01;

      const numerator = 2 * (d1x - dx2);
      const denominator = 2 * (d1x - 2 * dx2 + d3x);
      const quadroot =
        (2 * dx2 - 2 * d1x) ** 2 - 2 * d1x * denominator;
      const root = Math.sqrt(quadroot);
      const t1 = (numerator + root) / denominator;
      const t2 = (numerator - root) / denominator;

      if (0 < t1 && t1 < 1)
        checkXbounds(bounds, getBezierValue(t1, this.p1x, this.p2x, this.p3x, this.p4x));
      if (0 < t2 && t2 < 1)
        checkXbounds(bounds, getBezierValue(t2, this.p1x, this.p2x, this.p3x, this.p4x));
    }

    // Y bounds
    if (
      this.p2y < bounds.ymin ||
      this.p2y > bounds.ymax ||
      this.p3y < bounds.ymin ||
      this.p3y > bounds.ymax
    ) {
      let dy2 = d2y;
      if (d1y + d3y !== 2 * dy2) dy2 += 0.01;

      const numerator = 2 * (d1y - dy2);
      const denominator = 2 * (d1y - 2 * dy2 + d3y);
      const quadroot =
        (2 * dy2 - 2 * d1y) ** 2 - 2 * d1y * denominator;
      const root = Math.sqrt(quadroot);
      const t1 = (numerator + root) / denominator;
      const t2 = (numerator - root) / denominator;

      if (0 < t1 && t1 < 1)
        checkYbounds(bounds, getBezierValue(t1, this.p1y, this.p2y, this.p3y, this.p4y));
      if (0 < t2 && t2 < 1)
        checkYbounds(bounds, getBezierValue(t2, this.p1y, this.p2y, this.p3y, this.p4y));
    }

    return bounds;
  }

  // -----------------------------------------------------------------------
  // Line detection
  // -----------------------------------------------------------------------

  isLine(precision: number = 1): false | 'horizontal' | 'vertical' | 'diagonal' {
    const rex =
      _round(this.p1x, precision) === _round(this.p2x, precision) &&
      _round(this.p1x, precision) === _round(this.p3x, precision) &&
      _round(this.p1x, precision) === _round(this.p4x, precision);
    if (rex) return 'vertical';

    const rey =
      _round(this.p1y, precision) === _round(this.p2y, precision) &&
      _round(this.p1y, precision) === _round(this.p3y, precision) &&
      _round(this.p1y, precision) === _round(this.p4y, precision);
    if (rey) return 'horizontal';

    const red =
      pointsAreCollinear(this.getCoord(1), this.getCoord(4), this.getCoord(2)) &&
      pointsAreCollinear(this.getCoord(1), this.getCoord(4), this.getCoord(3));
    if (red) return 'diagonal';

    return false;
  }

  // -----------------------------------------------------------------------
  // Splitting
  // -----------------------------------------------------------------------

  split(sp: number | CoordData): [Segment, Segment] | false {
    if (typeof sp === 'object' && sp !== null && 'x' in sp && 'y' in sp) {
      return this.splitAtCoord(sp as CoordData);
    }
    if (typeof sp === 'number' && !isNaN(sp)) {
      return this.splitAtTime(sp);
    }
    return false;
  }

  splitAtTime(t: number = 0.5): [Segment, Segment] {
    const fs = t;
    const rs = 1 - fs;

    const x12 = this.p1x * rs + this.p2x * fs;
    const y12 = this.p1y * rs + this.p2y * fs;
    const x23 = this.p2x * rs + this.p3x * fs;
    const y23 = this.p2y * rs + this.p3y * fs;
    const x34 = this.p3x * rs + this.p4x * fs;
    const y34 = this.p3y * rs + this.p4y * fs;
    const x123 = x12 * rs + x23 * fs;
    const y123 = y12 * rs + y23 * fs;
    const x234 = x23 * rs + x34 * fs;
    const y234 = y23 * rs + y34 * fs;
    const x1234 = x123 * rs + x234 * fs;
    const y1234 = y123 * rs + y234 * fs;

    return [
      new Segment({
        p1x: this.p1x, p1y: this.p1y,
        p2x: x12, p2y: y12,
        p3x: x123, p3y: y123,
        p4x: x1234, p4y: y1234,
      }),
      new Segment({
        p1x: x1234, p1y: y1234,
        p2x: x234, p2y: y234,
        p3x: x34, p3y: y34,
        p4x: this.p4x, p4y: this.p4y,
      }),
    ];
  }

  splitAtCoord(co: CoordData): [Segment, Segment] | false {
    if (this.containsTerminalPoint(co, 0.1)) return false;

    if (this.line && this.line !== 'diagonal') {
      let newx = 0;
      let newy = 0;
      let online = false;

      if (this.line === 'horizontal') {
        if (_round(co.y, 2) === _round(this.p1y, 2)) {
          if (
            co.x > Math.min(this.p1x, this.p4x) &&
            co.x < Math.max(this.p1x, this.p4x)
          ) {
            newx = co.x;
            newy = this.p1y;
            online = true;
          }
        }
      } else if (this.line === 'vertical') {
        if (_round(co.x, 2) === _round(this.p1x, 2)) {
          if (
            co.y > Math.min(this.p1y, this.p4y) &&
            co.y < Math.max(this.p1y, this.p4y)
          ) {
            newx = this.p1x;
            newy = co.y;
            online = true;
          }
        }
      }

      if (!online) return false;

      return [
        new Segment({ p1x: this.p1x, p1y: this.p1y, p4x: newx, p4y: newy }),
        new Segment({ p1x: newx, p1y: newy, p4x: this.p4x, p4y: this.p4y }),
      ];
    }

    if (this.pointIsWithinMaxes(co)) {
      const threshold = 0.1;
      const sp = this.getSplitFromCoord(co, threshold);
      if (sp && sp.distance < threshold) {
        return this.splitAtTime(sp.split);
      }
    }

    return false;
  }

  splitSegmentAtProvidedCoords(coords: CoordData[], threshold?: number): Segment[] {
    const segs: Segment[] = [this.clone()];

    for (let x = 0; x < coords.length; x++) {
      for (let s = 0; s < segs.length; s++) {
        if (!segs[s].containsTerminalPoint(coords[x], threshold)) {
          const tr = segs[s].splitAtCoord(coords[x]);
          if (tr) {
            segs.splice(s, 1, tr[0], tr[1]);
          }
        }
      }
    }

    return segs;
  }

  // -----------------------------------------------------------------------
  // Containment
  // -----------------------------------------------------------------------

  pointIsWithinMaxes(co: CoordData): boolean {
    const m = this.getMaxes();
    return co.x <= m.xmax && co.x >= m.xmin && co.y <= m.ymax && co.y >= m.ymin;
  }

  containsTerminalPoint(pt: CoordData, threshold: number = 1): 'start' | 'end' | false {
    if (this.containsStartPoint(pt, threshold)) return 'start';
    if (this.containsEndPoint(pt, threshold)) return 'end';
    return false;
  }

  containsStartPoint(pt: CoordData, threshold: number = 1): boolean {
    return coordsAreEqual(this.getCoord(1), pt, threshold);
  }

  containsEndPoint(pt: CoordData, threshold: number = 1): boolean {
    return coordsAreEqual(this.getCoord(4), pt, threshold);
  }

  containsPointOnCurve(pt: CoordData, threshold?: number): boolean {
    if (this.containsTerminalPoint(pt, threshold)) return true;
    if (this.line) return this.containsPointOnLine(pt);

    const thr = isval(threshold) ? threshold! : 0.1;
    const t = this.getSplitFromCoord(pt, thr);
    return t !== false && t.distance < thr;
  }

  containsPointOnLine(pt: CoordData): boolean {
    if (!this.line) return false;
    if (this.containsTerminalPoint(pt)) return false;

    function within(l: number, m: number, r: number): boolean {
      return (l <= m && m <= r) || (r <= m && m <= l);
    }

    if (
      within(this.p1x, pt.x, this.p4x) &&
      within(this.p1y, pt.y, this.p4y) &&
      pointsAreCollinear(this.getCoord(1), this.getCoord(4), pt)
    ) {
      return true;
    }

    return false;
  }

  // -----------------------------------------------------------------------
  // Other
  // -----------------------------------------------------------------------

  getReverse(): Segment {
    return new Segment({
      p1x: this.p4x, p1y: this.p4y,
      p2x: this.p3x, p2y: this.p3y,
      p3x: this.p2x, p3y: this.p2y,
      p4x: this.p1x, p4y: this.p1y,
    });
  }

  convertToLine(): Segment {
    return new Segment({
      p1x: this.p1x, p1y: this.p1y,
      p4x: this.p4x, p4y: this.p4y,
    });
  }

  isRedundantTo(s: Segment): boolean {
    if (!this.line) return false;
    return (
      s.containsPointOnLine(this.getCoord(1)) &&
      s.containsPointOnLine(this.getCoord(4))
    );
  }

  preceeds(s2: Segment, threshold: number = 1): boolean {
    return coordsAreEqual(this.getCoord(4), s2.getCoord(1), threshold);
  }

  // -----------------------------------------------------------------------
  // Round
  // -----------------------------------------------------------------------

  round(precision: number = 3): void {
    this.p1x = _round(this.p1x, precision);
    this.p1y = _round(this.p1y, precision);
    this.p2x = _round(this.p2x, precision);
    this.p2y = _round(this.p2y, precision);
    this.p3x = _round(this.p3x, precision);
    this.p3y = _round(this.p3y, precision);
    this.p4x = _round(this.p4x, precision);
    this.p4y = _round(this.p4y, precision);
  }

  // -----------------------------------------------------------------------
  // toString
  // -----------------------------------------------------------------------

  toString(precision: number = 1): string {
    return (
      _round(this.p1x, precision) + '\t' + _round(this.p1y, precision) + '\n' +
      _round(this.p4x, precision) + '\t' + _round(this.p4y, precision) + '\n'
    );
  }

  // -----------------------------------------------------------------------
  // Static – intersection helpers
  // -----------------------------------------------------------------------

  static findSegmentIntersections(
    s1: Segment,
    s2: Segment,
    depth: number = 0,
  ): string[] {
    // Check for overlapping / coincident segments
    if (depth === 0) {
      const co = Segment.findOverlappingLineSegmentIntersections(s1, s2);
      if (co.length) return co;
    }

    // Both are lines – check for crossing intersection
    if (depth === 0) {
      const cr = Segment.findCrossingLineSegmentIntersections(s1, s2);
      if (cr.length) return cr;
    }

    // Edge case – end points overlapping the other segment
    if (depth === 0) {
      const ep = Segment.findEndPointSegmentIntersections(s1, s2);
      if (ep.length) return ep;
    }

    // Check to stop recursion
    const s1m = s1.getFastMaxes();
    const s2m = s2.getFastMaxes();

    if (!maxesOverlap(s1m, s2m)) return [];

    const threshold = 0.0005;
    const precision = 3;

    let s1w = s1m.xmax - s1m.xmin;
    let s1h = s1m.ymax - s1m.ymin;
    let s2w = s2m.xmax - s2m.xmin;
    let s2h = s2m.ymax - s2m.ymin;

    if (
      s1w < threshold &&
      s1h < threshold &&
      s2w < threshold &&
      s2h < threshold
    ) {
      s1w *= 0.5;
      s1h *= 0.5;
      s2w *= 0.5;
      s2h *= 0.5;
      const x = _round(
        (s1m.xmin + s1w + (s2m.xmin + s2w)) / 2,
        precision,
      );
      const y = _round(
        (s1m.ymin + s1h + (s2m.ymin + s2h)) / 2,
        precision,
      );
      return [`${x}/${y}`];
    }

    // More recursion needed
    let re: string[] = [];
    const s1split = s1.splitAtTime(0.5);
    const s2split = s2.splitAtTime(0.5);
    let pairs: [Segment, Segment][] = [
      [s1split[0], s2split[0]],
      [s1split[0], s2split[1]],
      [s1split[1], s2split[1]],
      [s1split[1], s2split[0]],
    ];

    pairs = pairs.filter((p) =>
      maxesOverlap(p[0].getFastMaxes(), p[1].getFastMaxes(), 'inclusive'),
    );

    for (const p of pairs) {
      re = re.concat(Segment.findSegmentIntersections(p[0], p[1], depth + 1));
    }

    re = re.filter(duplicates);
    return re;
  }

  static findOverlappingLineSegmentIntersections(s1: Segment, s2: Segment): string[] {
    const re: string[] = [];
    if (s1.containsPointOnLine(s2.getCoord(1))) re.push(`${s2.p1x}/${s2.p1y}`);
    if (s1.containsPointOnLine(s2.getCoord(4))) re.push(`${s2.p4x}/${s2.p4y}`);
    if (s2.containsPointOnLine(s1.getCoord(1))) re.push(`${s1.p1x}/${s1.p1y}`);
    if (s2.containsPointOnLine(s1.getCoord(4))) re.push(`${s1.p4x}/${s1.p4y}`);
    return re;
  }

  static findCrossingLineSegmentIntersections(s1: Segment, s2: Segment): string[] {
    if (!s1.line || !s2.line) return [];

    const d1x = s1.p4x - s1.p1x;
    const d1y = s1.p4y - s1.p1y;
    const d2x = s2.p4x - s2.p1x;
    const d2y = s2.p4y - s2.p1y;

    const denom = -1 * d2x * d1y + d1x * d2y;
    const s = (-1 * d1y * (s1.p1x - s2.p1x) + d1x * (s1.p1y - s2.p1y)) / denom;
    const t = (d2x * (s1.p1y - s2.p1y) - d2y * (s1.p1x - s2.p1x)) / denom;

    if (s >= 0 && s <= 1 && t >= 0 && t <= 1) {
      const rx = numSan(s1.p1x + t * d1x);
      const ry = numSan(s1.p1y + t * d1y);
      const pt: CoordData = { x: rx, y: ry, xlock: false, ylock: false };

      if (
        s1.containsTerminalPoint(pt) &&
        s2.containsTerminalPoint(pt)
      ) {
        return [];
      }

      return [`${rx}/${ry}`];
    }

    return [];
  }

  static findEndPointSegmentIntersections(s1: Segment, s2: Segment): string[] {
    const s2s = s2.getCoord(1);
    const s2e = s2.getCoord(4);
    const s1s = s1.getCoord(1);
    const s1e = s1.getCoord(4);

    const re: string[] = [];
    if (s1.containsPointOnCurve(s2s)) re.push(Segment.coordToIx(s2s));
    if (s1.containsPointOnCurve(s2e)) re.push(Segment.coordToIx(s2e));
    if (s2.containsPointOnCurve(s1s)) re.push(Segment.coordToIx(s1s));
    if (s2.containsPointOnCurve(s1e)) re.push(Segment.coordToIx(s1e));
    return re;
  }

  static segmentsAreEqual(s1: Segment, s2: Segment, threshold: number = 1): boolean {
    return segmentsAreEqual(s1, s2, threshold);
  }

  static pointsAreCollinear(
    a: CoordData,
    b: CoordData,
    c: CoordData,
    precision: number = 3,
  ): boolean {
    return pointsAreCollinear(a, b, c, precision);
  }

  static getBezierValue(t: number, p0: number, p1: number, p2: number, p3: number): number {
    return getBezierValue(t, p0, p1, p2, p3);
  }

  static ixToCoord(ix: string): CoordData {
    const parts = ix.split('/');
    return {
      x: parseFloat(parts[0]),
      y: parseFloat(parts[1]),
      xlock: false,
      ylock: false,
    };
  }

  static coordToIx(co: CoordData): string {
    return `${co.x}/${co.y}`;
  }
}
