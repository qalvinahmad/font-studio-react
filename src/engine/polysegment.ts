// ---------------------------------------------------------------------------
// Font Studio – PolySegment class
// ---------------------------------------------------------------------------

import type { CoordData, Maxes } from './types';
import {
  coordsAreEqual,
  duplicates,
} from './functions';
import { Segment } from './segment';
import { Coord } from './coord';
import { PathPoint } from './pathpoint';
import { Path } from './path';

// ---------------------------------------------------------------------------
// PolySegment
// ---------------------------------------------------------------------------

export class PolySegment {
  segments: Segment[];

  constructor(oa?: { segments?: Segment[] }) {
    this.segments = [];
    const input = oa?.segments ?? [];
    for (let i = 0; i < input.length; i++) {
      this.segments[i] =
        input[i] instanceof Segment ? input[i].clone() : new Segment(input[i]);
    }
  }

  // -----------------------------------------------------------------------
  // Clone
  // -----------------------------------------------------------------------

  clone(): PolySegment {
    return new PolySegment({ segments: this.segments.map((s) => s.clone()) });
  }

  // -----------------------------------------------------------------------
  // Conversion back to Path
  // -----------------------------------------------------------------------

  getPath(): Path {
    const pp = [];
    const segs = this.segments;

    pp.push(makePathPointFromSegments(segs[segs.length - 1], segs[0]));

    for (let s = 0; s < segs.length - 1; s++) {
      pp.push(makePathPointFromSegments(segs[s], segs[s + 1]));
    }

    return new Path({ pathpoints: pp });
  }

  // -----------------------------------------------------------------------
  // Intersections
  // -----------------------------------------------------------------------

  findIntersections(): string[] {
    let ix: string[] = [];

    for (let i = 0; i < this.segments.length; i++) {
      for (let j = i; j < this.segments.length; j++) {
        if (j !== i) {
          const s1 = this.segments[i].clone();
          const s2 = this.segments[j].clone();
          ix = ix.concat(Segment.findSegmentIntersections(s1, s2));
        }
      }
    }

    return ix.filter(duplicates);
  }

  // -----------------------------------------------------------------------
  // Splitting
  // -----------------------------------------------------------------------

  splitSegmentsAtProvidedIntersections(
    ixarr: string[],
    threshold?: number,
  ): void {
    const coords: CoordData[] = ixarr.map((v) => Segment.ixToCoord(v));
    let result: Segment[] = [];

    for (let s = 0; s < this.segments.length; s++) {
      result = result.concat(
        this.segments[s].splitSegmentAtProvidedCoords(coords, threshold),
      );
    }

    this.segments = result;
  }

  splitSegment(seg: Segment, t: number | CoordData): void {
    for (let s = 0; s < this.segments.length; s++) {
      if (this.segments.length > 100) return;

      if (Segment.segmentsAreEqual(seg, this.segments[s])) {
        const ns = this.segments[s].split(t);
        if (ns) {
          this.segments.splice(s, 1, ns[0], ns[1]);
          s++;
        }
      }
    }
  }

  // -----------------------------------------------------------------------
  // Stitching
  // -----------------------------------------------------------------------

  stitchSegmentsTogether(): PolySegment[] {
    const source = this.clone().segments;
    const sorted: Segment[] = [];
    const result: PolySegment[] = [];

    function getNextSegment(co: CoordData): Segment | false {
      // Try forward direction
      for (let s = 0; s < source.length; s++) {
        const ts = source[s];
        if (ts.containsStartPoint(co, 0)) {
          const re = ts.clone();
          (ts as Segment & { objtype?: string }).objtype = `${result.length}.${sorted.length}`;
          return re;
        }
      }

      // Try reversed direction
      for (let r = 0; r < source.length; r++) {
        const ts = source[r].getReverse();
        if (source[r].containsStartPoint(co, 0)) {
          const re = source[r].getReverse().clone();
          (source[r] as Segment & { objtype?: string }).objtype = `R${result.length}.${sorted.length}`;
          return re;
        }
      }

      return false;
    }

    function getNextUnusedSegmentP1(): CoordData | false {
      for (let s = 0; s < source.length; s++) {
        if (!(source[s] as Segment & { objtype?: string }).objtype) {
          return source[s].getCoord(1);
        }
      }
      return false;
    }

    let nextcoord: CoordData | false = getNextUnusedSegmentP1();

    for (let i = 0; i < source.length; i++) {
      if (!nextcoord) break;

      const reseg = getNextSegment(nextcoord);

      if (reseg) {
        sorted.push(reseg);
        nextcoord = reseg.getCoord(4);
      } else {
        if (sorted.length) {
          result.push(new PolySegment({ segments: [...sorted] }));
          sorted.length = 0;
          nextcoord = getNextUnusedSegmentP1();
          i--;
        }
      }
    }

    // Fencepost
    if (sorted.length) {
      result.push(new PolySegment({ segments: [...sorted] }));
    }

    return result;
  }

  // -----------------------------------------------------------------------
  // Segment filtering
  // -----------------------------------------------------------------------

  removeZeroLengthSegments(): void {
    for (const s of this.segments) {
      if (coordsAreEqual(s.getCoord(1), s.getCoord(4))) {
        if (s.line) {
          (s as Segment & { objtype?: string }).objtype = 'LZERO';
        } else if (
          coordsAreEqual(s.getCoord(1), s.getCoord(2)) &&
          coordsAreEqual(s.getCoord(1), s.getCoord(3))
        ) {
          (s as Segment & { objtype?: string }).objtype = 'ZERO';
        }
      }
    }

    this.segments = this.segments.filter(
      (s) => !(s as Segment & { objtype?: string }).objtype || (s as Segment & { objtype?: string }).objtype === 'segment',
    );
  }

  removeDuplicateSegments(): void {
    for (let x = 0; x < this.segments.length; x++) {
      for (let y = x; y < this.segments.length; y++) {
        if (x !== y && this.segments[x] && this.segments[y]) {
          if (Segment.segmentsAreEqual(this.segments[x], this.segments[y])) {
            (this.segments[y] as Segment & { objtype?: string }).objtype = 'DUPE';
          }
          if (Segment.segmentsAreEqual(this.segments[x], this.segments[y].getReverse())) {
            (this.segments[y] as Segment & { objtype?: string }).objtype = 'REVERSE';
          }
        }
      }
    }

    this.segments = this.segments.filter(
      (s) => !(s as Segment & { objtype?: string }).objtype || (s as Segment & { objtype?: string }).objtype === 'segment',
    );
  }

  removeRedundantSegments(): void {
    for (let s = 0; s < this.segments.length; s++) {
      for (let t = 0; t < this.segments.length; t++) {
        if (s !== t && this.segments[s] && this.segments[t]) {
          if (this.segments[s].isRedundantTo(this.segments[t])) {
            (this.segments[s] as Segment & { objtype?: string }).objtype = 'REDUNDANT';
          }
        }
      }
    }

    this.segments = this.segments.filter(
      (s) => !(s as Segment & { objtype?: string }).objtype || (s as Segment & { objtype?: string }).objtype === 'segment',
    );
  }

  removeNonConnectingSegments(): void {
    const connected1: boolean[] = [];
    const connected4: boolean[] = [];
    const threshold = 1;

    for (let t = 0; t < this.segments.length; t++) {
      const test = this.segments[t];
      connected1[t] = false;
      connected4[t] = false;

      for (let a = 0; a < this.segments.length; a++) {
        if (t !== a) {
          const against = this.segments[a];
          if (against.containsTerminalPoint(test.getCoord(1), threshold))
            connected1[t] = true;
          if (against.containsTerminalPoint(test.getCoord(4), threshold))
            connected4[t] = true;
          if (connected1[t] && connected4[t]) break;
        }
      }
    }

    for (let c = 0; c < this.segments.length; c++) {
      if (!(connected1[c] && connected4[c])) {
        (this.segments[c] as Segment & { objtype?: string }).objtype = 'NON CONNECTED';
      }
    }

    this.segments = this.segments.filter(
      (s) => !(s as Segment & { objtype?: string }).objtype || (s as Segment & { objtype?: string }).objtype === 'segment',
    );
  }

  combineInlineSegments(): void {
    for (let s = 0; s < this.segments.length; s++) {
      const ts = this.segments[s];
      const ns =
        s === this.segments.length - 1
          ? this.segments[0]
          : this.segments[s + 1];

      if (ts.line && ts.line === ns.line) {
        this.segments[s] = new Segment({
          p1x: ts.p1x,
          p1y: ts.p1y,
          p4x: ns.p4x,
          p4y: ns.p4y,
        });
        this.segments.splice(s + 1, 1);
        s--;
      }
    }
  }

  removeSegmentsOverlappingShape(shape: {
    isHere: (px: number, py: number) => boolean;
    sx_cx: (x: number) => number;
    sy_cy: (y: number) => number;
  }): void {
    const pt = 3;

    const testForHit = (seg: Segment, splitT: number): boolean => {
      const split = seg.splitAtTime(splitT);
      const tx = split[0].p4x;
      const ty = split[0].p4y;

      if (!shape.isHere(shape.sx_cx(tx), shape.sy_cy(ty + pt))) return false;
      if (!shape.isHere(shape.sx_cx(tx), shape.sy_cy(ty - pt))) return false;
      if (!shape.isHere(shape.sx_cx(tx + pt), shape.sy_cy(ty))) return false;
      if (!shape.isHere(shape.sx_cx(tx - pt), shape.sy_cy(ty))) return false;
      if (!shape.isHere(shape.sx_cx(tx), shape.sy_cy(ty))) return false;
      return true;
    };

    for (const seg of this.segments) {
      if (testForHit(seg, 0.33) && testForHit(seg, 0.66)) {
        (seg as Segment & { objtype?: string }).objtype = 'hit';
      }
    }

    this.segments = this.segments.filter(
      (s) => !(s as Segment & { objtype?: string }).objtype || (s as Segment & { objtype?: string }).objtype === 'segment',
    );
  }

  // -----------------------------------------------------------------------
  // Containment
  // -----------------------------------------------------------------------

  containsSegment(seg: Segment): boolean {
    for (const s of this.segments) {
      if (Segment.segmentsAreEqual(s, seg)) return true;
    }
    return false;
  }

  // -----------------------------------------------------------------------
  // Round
  // -----------------------------------------------------------------------

  round(precision: number = 3): void {
    for (const s of this.segments) {
      s.round(precision);
    }
  }

  // -----------------------------------------------------------------------
  // Debug drawing
  // -----------------------------------------------------------------------

  drawPolySegmentOutline(
    ctx: CanvasRenderingContext2D,
    dx: number = 0,
    dy: number = 0,
  ): void {
    const colors = ['#00FF00', '#FF00FF', '#FFFF00', '#00FFFF', '#FF8800', '#8800FF'];
    for (let s = 0; s < this.segments.length; s++) {
      const seg = this.segments[s];
      const color = colors[s % colors.length];

      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(seg.p1x + dx, seg.p1y + dy);
      ctx.bezierCurveTo(
        seg.p2x + dx, seg.p2y + dy,
        seg.p3x + dx, seg.p3y + dy,
        seg.p4x + dx, seg.p4y + dy,
      );
      ctx.stroke();
      ctx.closePath();
    }
  }
}

// ---------------------------------------------------------------------------
// Helper: stitch two segments into a PathPoint
// ---------------------------------------------------------------------------

function makePathPointFromSegments(seg1: Segment, seg2: Segment): PathPoint {
  const pp = new PathPoint({
    H1: { x: seg1.p3x, y: seg1.p3y, xlock: false, ylock: false },
    P: { x: seg2.p1x, y: seg2.p1y, xlock: false, ylock: false },
    H2: { x: seg2.p2x, y: seg2.p2y, xlock: false, ylock: false },
    useh1: true,
    useh2: true,
  });

  if (seg1.line || coordsAreEqual(pp.H1, pp.P)) pp.useh1 = false;
  if (seg2.line || coordsAreEqual(pp.H2, pp.P)) pp.useh2 = false;

  return pp;
}
