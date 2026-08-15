// ---------------------------------------------------------------------------
// Font Studio – Path class
// ---------------------------------------------------------------------------

import type { CoordData, Maxes, PathPointData, UIView } from './types';
import {
  round as _round,
  isval,
  coordsAreEqual,
  duplicates,
  makeUIMins,
  getOverallMaxes,
} from './functions';
import { maxesOverlap } from './maxes';
import { Coord } from './coord';
import { PathPoint } from './pathpoint';
import { Segment } from './segment';
import { PolySegment } from './polysegment';

// ---------------------------------------------------------------------------
// Path
// ---------------------------------------------------------------------------

export class Path {
  pathpoints: PathPoint[];
  winding: number;
  maxes: Maxes;
  cache: {
    segments: (Segment | undefined)[];
    segmentlengths: number[];
    svgpathdata?: string;
  };

  constructor(oa?: { pathpoints?: PathPoint[]; winding?: number; maxes?: Maxes }) {
    this.pathpoints = [];
    if (oa?.pathpoints && oa.pathpoints.length) {
      for (let i = 0; i < oa.pathpoints.length; i++) {
        this.pathpoints[i] =
          oa.pathpoints[i] instanceof PathPoint
            ? oa.pathpoints[i]
            : new PathPoint(oa.pathpoints[i]);
        this.pathpoints[i].parentpath = this as unknown as PathPointData['parentpath'];
      }
    }

    this.winding = isval(oa?.winding) ? oa!.winding : this.findWinding();
    this.maxes = oa?.maxes ?? makeUIMins();
    this.cache = { segments: [], segmentlengths: [] };

    if (this.pathpoints && this.calcMaxes) this.calcMaxes();
  }

  // -----------------------------------------------------------------------
  // Clone
  // -----------------------------------------------------------------------

  clone(): Path {
    return new Path({
      pathpoints: this.pathpoints.map((pp) => pp.clone()),
      winding: this.winding,
      maxes: { ...this.maxes },
    });
  }

  // -----------------------------------------------------------------------
  // Accessors
  // -----------------------------------------------------------------------

  getPathPoints(): PathPoint[] {
    return this.pathpoints;
  }

  // -----------------------------------------------------------------------
  // Segment helpers
  // -----------------------------------------------------------------------

  getSegment(num: number = 0): Segment {
    num = num % this.pathpoints.length;

    if (this.cache.segments[num]) return this.cache.segments[num]!;
    this.cache.segments = [];

    const pp1 = this.pathpoints[num];
    const pp2 = this.pathpoints[this.getNextPointNum(num)];

    const re = new Segment({
      p1x: pp1.P.x,
      p1y: pp1.P.y,
      p2x: pp1.getH2x(),
      p2y: pp1.getH2y(),
      p3x: pp2.getH1x(),
      p3y: pp2.getH1y(),
      p4x: pp2.P.x,
      p4y: pp2.P.y,
    });

    this.cache.segments[num] = re;
    return re;
  }

  getPolySegment(): PolySegment {
    const seg: Segment[] = [];
    for (let pp = 0; pp < this.pathpoints.length; pp++) {
      seg.push(this.getSegment(pp));
    }
    return new PolySegment({ segments: seg });
  }

  getQuickSegmentLength(num: number): number {
    return this.getSegment(num).getQuickLength();
  }

  // -----------------------------------------------------------------------
  // Bounding box
  // -----------------------------------------------------------------------

  getMaxes(): Maxes {
    if (this.maxes.xmin === Infinity) this.calcMaxes();
    return { ...this.maxes };
  }

  calcMaxes(): void {
    this.maxes = makeUIMins();

    for (let s = 0; s < this.pathpoints.length; s++) {
      const seg = this.getSegment(s);
      const tbounds = seg.getMaxes();
      this.maxes = getOverallMaxes([this.maxes, tbounds]);
      this.cache.segments[s] = seg;
    }

    this.maxes.xmax = _round(this.maxes.xmax, 4);
    this.maxes.xmin = _round(this.maxes.xmin, 4);
    this.maxes.ymax = _round(this.maxes.ymax, 4);
    this.maxes.ymin = _round(this.maxes.ymin, 4);
  }

  getWidth(): number {
    return Math.max(this.maxes.xmax - this.maxes.xmin, 0);
  }

  getHeight(): number {
    return Math.max(this.maxes.ymax - this.maxes.ymin, 0);
  }

  // -----------------------------------------------------------------------
  // Index helpers
  // -----------------------------------------------------------------------

  getNextPointNum(pnum: number): number {
    pnum = parseInt(String(pnum), 10) || 0;
    pnum += 1;
    pnum = pnum % this.pathpoints.length;
    return pnum;
  }

  getPreviousPointNum(pnum: number): number {
    pnum = parseInt(String(pnum), 10) || 0;
    pnum -= 1;
    if (pnum < 0) pnum = pnum + this.pathpoints.length;
    return pnum;
  }

  // -----------------------------------------------------------------------
  // Winding
  // -----------------------------------------------------------------------

  getWinding(): number {
    if (!isval(this.winding)) {
      this.winding = this.findWinding();
    }
    return this.winding;
  }

  findWinding(secondtry?: boolean): number {
    let j: number;
    let k: number;
    let z: number;
    let count = -1;
    const parr = this.pathpoints;

    if (parr.length === 2) {
      count = parr[1].P.x > parr[0].P.x ? -1 : 1;
    } else if (parr.length > 2) {
      for (let i = 0; i < parr.length; i++) {
        j = (i + 1) % parr.length;
        k = (i + 2) % parr.length;
        z =
          (parr[j].P.x - parr[i].P.x) * (parr[k].P.y - parr[j].P.y) -
          (parr[j].P.y - parr[i].P.y) * (parr[k].P.x - parr[j].P.x);

        if (z < 0) count--;
        else if (z > 0) count++;
      }
    }

    if (count === 0 && !secondtry) {
      this.reverseWinding();
      count = this.findWinding(true) * -1;
      this.reverseWinding();
    }

    this.winding = count;
    return count;
  }

  reverseWinding(): void {
    if (this.pathpoints) {
      for (let i = 0; i < this.pathpoints.length; i++) {
        const pp = this.pathpoints[i];
        const HT = pp.H1.clone();
        pp.H1 = pp.H2.clone();
        pp.H2 = HT;
        if (pp.useh1 !== pp.useh2) {
          pp.useh1 = !pp.useh1;
          pp.useh2 = !pp.useh2;
        }
      }

      this.pathpoints.reverse();
      const post = this.pathpoints.pop()!;
      this.pathpoints.unshift(post);
      this.findWinding(true);
    }
  }

  // -----------------------------------------------------------------------
  // Size and position
  // -----------------------------------------------------------------------

  setPathSize(nw: number | false, nh: number | false, ratiolock?: boolean): void {
    if (nw !== false) nw = parseFloat(String(nw));
    if (nh !== false) nh = parseFloat(String(nh));
    const dw = nw !== false ? (nw as number) - this.getWidth() : 0;
    const dh = nh !== false ? (nh as number) - this.getHeight() : 0;
    this.updatePathSize(dw, dh, ratiolock);
  }

  updatePathSize(dw: number, dh: number, ratiolock?: boolean): void {
    dw = parseFloat(String(dw)) || 0;
    dh = parseFloat(String(dh)) || 0;

    if (!dw && !dh) return;

    if (ratiolock) {
      if (dw !== dh) {
        const ratio = this.getWidth() / this.getHeight();
        if (Math.abs(dw) > Math.abs(dh)) {
          dh = dw / ratio;
        } else {
          dw = dh * ratio;
        }
      }
    }

    let oldw = this.getWidth();
    if (oldw === 0) oldw = 1;
    let oldh = this.getHeight();
    if (oldh === 0) oldh = 1;

    const neww = Math.max(oldw + dw, 1);
    const newh = Math.max(oldh + dh, 1);

    const ratiodh = newh / oldh;
    const ratiodw = neww / oldw;

    if (ratiolock && (neww <= 1 || newh <= 1)) return;

    for (const pp of this.pathpoints) {
      pp.P.x = (pp.P.x - this.maxes.xmin) * ratiodw + this.maxes.xmin;
      pp.H1.x = (pp.H1.x - this.maxes.xmin) * ratiodw + this.maxes.xmin;
      pp.H2.x = (pp.H2.x - this.maxes.xmin) * ratiodw + this.maxes.xmin;
      pp.P.y = (pp.P.y - this.maxes.ymin) * ratiodh + this.maxes.ymin;
      pp.H1.y = (pp.H1.y - this.maxes.ymin) * ratiodh + this.maxes.ymin;
      pp.H2.y = (pp.H2.y - this.maxes.ymin) * ratiodh + this.maxes.ymin;
    }

    this.calcMaxes();
  }

  setPathPosition(
    nx: number | false,
    ny: number | false,
    force?: boolean,
  ): void {
    if (nx !== false) nx = parseFloat(String(nx));
    if (ny !== false) ny = parseFloat(String(ny));

    const dx = nx !== false ? (nx as number) * 1 - this.maxes.xmin : 0;
    const dy = ny !== false ? (ny as number) * 1 - this.maxes.ymax : 0;
    this.updatePathPosition(dx, dy, force);
  }

  updatePathPosition(dx: number, dy: number, force?: boolean): void {
    if (dx !== false) dx = parseFloat(String(dx)) || 0;
    if (dy !== false) dy = parseFloat(String(dy)) || 0;

    for (const pp of this.pathpoints) {
      pp.updatePathPointPosition('P', dx, dy, force);
    }

    this.changed();
  }

  // -----------------------------------------------------------------------
  // Transform
  // -----------------------------------------------------------------------

  rotate(deltaRad: number, about?: Coord, snap?: boolean): void {
    for (const pp of this.pathpoints) {
      pp.rotate(deltaRad, about, snap);
    }
    this.changed();
  }

  flipNS(mid?: number): void {
    const ly = this.maxes.ymax;

    if (!isval(mid)) {
      mid = this.getHeight() / 2 + this.maxes.ymin;
    }

    for (const pp of this.pathpoints) {
      pp.P.y += (mid! - pp.P.y) * 2;
      pp.H1.y += (mid! - pp.H1.y) * 2;
      pp.H2.y += (mid! - pp.H2.y) * 2;
    }

    this.setPathPosition(false, ly);
    this.reverseWinding();
  }

  flipEW(mid?: number): void {
    const lx = this.maxes.xmin;

    if (!isval(mid)) {
      mid = this.getWidth() / 2 + this.maxes.xmin;
    }

    for (const pp of this.pathpoints) {
      pp.P.x += (mid! - pp.P.x) * 2;
      pp.H1.x += (mid! - pp.H1.x) * 2;
      pp.H2.x += (mid! - pp.H2.x) * 2;
    }

    this.setPathPosition(lx, false);
    this.reverseWinding();
  }

  // -----------------------------------------------------------------------
  // Hit testing
  // -----------------------------------------------------------------------

  isHere(px: number, py: number, ctx: CanvasRenderingContext2D): boolean {
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.fillStyle = 'rgba(0,0,255,0.2)';
    ctx.beginPath();
    this.drawPath(ctx);
    ctx.closePath();
    ctx.fill();

    const imageData = ctx.getImageData(px, py, 1, 1);
    return imageData.data[3] > 0;
  }

  isOverControlPoint(x: number, y: number, nohandles?: boolean): false | { point: PathPoint; type: string } {
    for (let k = this.pathpoints.length - 1; k >= 0; k--) {
      const re = this.pathpoints[k].isOverControlPoint
        ? (this.pathpoints[k] as PathPoint & { isOverControlPoint?: (x: number, y: number, nh?: boolean) => false | { point: PathPoint; type: string } }).isOverControlPoint?.(x, y, nohandles)
        : false;
      if (re) return re;
    }
    return false;
  }

  // -----------------------------------------------------------------------
  // Path point manipulation
  // -----------------------------------------------------------------------

  addPathPoint(newpp?: PathPoint, addtostart?: boolean): PathPoint | false {
    if (!newpp) {
      newpp = new PathPoint({
        P: { x: 100, y: 100, xlock: false, ylock: false },
        H1: { x: 0, y: 0, xlock: false, ylock: false },
        H2: { x: 200, y: 200, xlock: false, ylock: false },
        type: 'corner',
        useh1: true,
        useh2: true,
      });
      newpp.parentpath = this as unknown as PathPointData['parentpath'];

      if (addtostart) {
        if (this.pathpoints.length > 0) {
          const firstpp = this.pathpoints[0];
          newpp.P.x = firstpp.P.x - 200;
          newpp.P.y = firstpp.P.y - 200;
        }
        this.pathpoints.unshift(newpp);
      } else {
        if (this.pathpoints.length > 0) {
          const lastpp = this.pathpoints[this.pathpoints.length - 1];
          newpp.P.x = lastpp.P.x + 200;
          newpp.P.y = lastpp.P.y + 200;
        }
        this.pathpoints.push(newpp);
      }
    } else {
      newpp.parentpath = this as unknown as PathPointData['parentpath'];
      this.pathpoints.push(newpp);
    }

    this.findWinding();
    this.changed();
    return newpp;
  }

  insertPathPoint(t: number = 0.5, pointnum?: number): PathPoint {
    const pp1i = pointnum ?? 0;
    const pp1 = this.pathpoints[pp1i];
    const pp2i = this.getNextPointNum(pp1i);
    const pp2 = this.pathpoints[pp2i];
    let ppn: PathPoint;

    if (this.pathpoints.length > 1) {
      const splits = this.getSegment(pp1i).splitAtTime(t);
      const s1 = splits[0];
      const s2 = splits[1];

      const nP = new Coord({ x: s1.p4x, y: s1.p4y });
      const nH1 = new Coord({ x: s1.p3x, y: s1.p3y });
      const nH2 = new Coord({ x: s2.p2x, y: s2.p2y });
      ppn = new PathPoint({
        P: nP,
        H1: nH1,
        H2: nH2,
        type: 'flat',
        useh1: true,
        useh2: true,
      });
      ppn.round();

      if (pp1.type === 'symmetric') pp1.type = 'flat';
      pp1.H2.x = s1.p2x;
      pp1.H2.y = s1.p2y;
      pp1.round();

      if (pp2.type === 'symmetric') pp2.type = 'flat';
      pp2.H1.x = s2.p3x;
      pp2.H1.y = s2.p3y;
      pp2.round();
    } else {
      const d = 100;
      ppn = new PathPoint({
        P: { x: pp1.P.x + d, y: pp1.P.y + d, xlock: false, ylock: false },
        H1: { x: pp1.getH2x() + d, y: pp1.getH2y() + d, xlock: false, ylock: false },
        H2: { x: pp1.getH1x() + d, y: pp1.getH1y() + d, xlock: false, ylock: false },
        type: pp1.type,
        useh1: true,
        useh2: true,
      });
    }

    ppn.parentpath = this as unknown as PathPointData['parentpath'];
    this.pathpoints.splice(pp2i, 0, ppn);
    this.changed();
    return ppn;
  }

  // -----------------------------------------------------------------------
  // Cache management
  // -----------------------------------------------------------------------

  changed(): void {
    this.cache = { segments: [], segmentlengths: [] };
    this.calcMaxes();
  }

  roundAll(precision: number = 9): void {
    for (const pp of this.pathpoints) {
      pp.round(precision);
    }
    this.changed();
  }

  // -----------------------------------------------------------------------
  // Export: SVG
  // -----------------------------------------------------------------------

  makeSVGpathData(precision: number = 8): string {
    if (!this.pathpoints || !this.pathpoints.length) return '';

    let re = '';

    re +=
      'M' +
      _round(this.pathpoints[0].getPx(), precision) +
      ',' +
      _round(this.pathpoints[0].getPy(), precision);

    for (let cp = 0; cp < this.pathpoints.length; cp++) {
      const p1 = this.pathpoints[cp];
      const p2 = this.pathpoints[this.getNextPointNum(cp)];
      re +=
        ' C' +
        _round(p1.getH2x(), precision) + ',' +
        _round(p1.getH2y(), precision) + ',' +
        _round(p2.getH1x(), precision) + ',' +
        _round(p2.getH1y(), precision) + ',' +
        _round(p2.getPx(), precision) + ',' +
        _round(p2.getPy(), precision);
    }

    re += 'Z';
    return re;
  }

  // -----------------------------------------------------------------------
  // Export: OpenType.js
  // -----------------------------------------------------------------------

  makeOpenTypeJSpath(
    otpath?: { moveTo: (x: number, y: number) => void; curveTo: (h1x: number, h1y: number, h2x: number, h2y: number, x: number, y: number) => void; close: () => void },
    roundOtf: boolean = false,
  ): unknown {
    const precision = roundOtf ? 0 : 9;

    // Create a minimal path object if none provided
    const path = otpath ?? {
      _commands: [] as unknown[],
      moveTo(x: number, y: number) { this._commands.push({ type: 'M', x, y }); },
      curveTo(h1x: number, h1y: number, h2x: number, h2y: number, x: number, y: number) {
        this._commands.push({ type: 'C', h1x, h1y, h2x, h2y, x, y });
      },
      close() { this._commands.push({ type: 'Z' }); },
    };

    if (!this.pathpoints || this.pathpoints.length === 0) {
      path.close();
      return path;
    }

    this.reverseWinding();

    path.moveTo(
      _round(this.pathpoints[0].P.x, precision),
      _round(this.pathpoints[0].P.y, precision),
    );

    for (let cp = 0; cp < this.pathpoints.length; cp++) {
      const p1 = this.pathpoints[cp];
      const p2 = this.pathpoints[this.getNextPointNum(cp)];
      path.curveTo(
        _round(p1.getH2x(), precision),
        _round(p1.getH2y(), precision),
        _round(p2.getH1x(), precision),
        _round(p2.getH1y(), precision),
        _round(p2.P.x, precision),
        _round(p2.P.y, precision),
      );
    }

    path.close();
    this.reverseWinding();
    return path;
  }

  // -----------------------------------------------------------------------
  // Export: PostScript
  // -----------------------------------------------------------------------

  genPathPostScript(
    lastx: number = 0,
    lasty: number = 0,
  ): { re: string; lastx: number; lasty: number } {
    if (!this.pathpoints) return { re: '', lastx, lasty };

    let p1: PathPoint, p2: PathPoint;

    let re =
      '\t\t\t\t' +
      (this.pathpoints[0].P.x - lastx) +
      ' ' +
      (this.pathpoints[0].P.y - lasty) +
      ' rmoveto \n';

    for (let cp = 0; cp < this.pathpoints.length; cp++) {
      p1 = this.pathpoints[cp];
      p2 = this.pathpoints[this.getNextPointNum(cp)];

      const p1h2x = p1.getH2x() - p1.P.x;
      const p1h2y = p1.getH2y() - p1.P.y;
      const p2h1x = p2.getH1x() - p1.getH2x();
      const p2h1y = p2.getH1y() - p1.getH2y();
      const p2ppx = p2.P.x - p2.getH1x();
      const p2ppy = p2.P.y - p2.getH1y();

      re +=
        '\t\t\t\t' +
        p1h2x + ' ' + p1h2y + ' ' +
        p2h1x + ' ' + p2h1y + ' ' +
        p2ppx + ' ' + p2ppy +
        ' rrcurveto \n';
    }

    return { re, lastx: p2!.P.x, lasty: p2!.P.y };
  }

  // -----------------------------------------------------------------------
  // Drawing
  // -----------------------------------------------------------------------

  drawPath(
    ctx: CanvasRenderingContext2D,
    view?: UIView,
  ): void {
    if (this.pathpoints === false || this.pathpoints.length < 2) return;

    let pp: PathPoint;
    let np: PathPoint;

    const tx = (x: number, v?: UIView) => v ? x * v.dz + v.dx : x;
    const ty = (y: number, v?: UIView) => v ? y * v.dz + v.dy : y;

    ctx.moveTo(
      tx(this.pathpoints[0].P.x, view),
      ty(this.pathpoints[0].P.y, view),
    );

    for (let cp = 0; cp < this.pathpoints.length; cp++) {
      pp = this.pathpoints[cp];
      np = this.pathpoints[this.getNextPointNum(cp)];

      if (pp.type === 'symmetric') pp.makeSymmetric('H1');
      else if (pp.type === 'flat') pp.makeFlat('H1');

      ctx.bezierCurveTo(
        tx(pp.getH2x(), view), ty(pp.getH2y(), view),
        tx(np.getH1x(), view), ty(np.getH1y(), view),
        tx(np.P.x, view), ty(np.P.y, view),
      );
    }
  }

  // -----------------------------------------------------------------------
  // Closest point on curve
  // -----------------------------------------------------------------------

  getClosestPointOnCurve(
    coord: CoordData,
    wantsecond?: boolean,
  ): { point: number; split: number; distance: number; x: number; y: number } | false {
    let first: { point: number; split: number; distance: number; x: number; y: number } | false = false;
    let second: typeof first = false;
    let mindistance = 999999999;

    for (let pp = 0; pp < this.pathpoints.length; pp++) {
      const grains = this.getSegment(pp).getQuickLength() * 100;

      for (let t = 0; t < 1; t += 1 / grains) {
        const check = this.getCoordFromSplit(t, pp);
        const d = Math.sqrt((check.x - coord.x) ** 2 + (check.y - coord.y) ** 2);

        if (d < mindistance) {
          if (first && first.point !== pp) second = { ...first };
          mindistance = d;
          first = { point: pp, split: t, distance: d, x: check.x, y: check.y };
        }
      }
    }

    return wantsecond ? second : first;
  }

  getCoordFromSplit(t: number, pointnum: number): CoordData {
    if (this.pathpoints.length > 1) {
      return this.getSegment(pointnum).getCoordFromSplit(t);
    }
    return this.pathpoints[0].P;
  }

  // -----------------------------------------------------------------------
  // Validation
  // -----------------------------------------------------------------------

  checkForNaN(): boolean {
    for (const tp of this.pathpoints) {
      if (
        isNaN(tp.P.x) || isNaN(tp.P.y) ||
        isNaN(tp.H1.x) || isNaN(tp.H1.y) ||
        isNaN(tp.H2.x) || isNaN(tp.H2.y)
      ) {
        return true;
      }
    }
    return false;
  }

  // -----------------------------------------------------------------------
  // Static – Path intersections
  // -----------------------------------------------------------------------

  static findPathIntersections(
    p1: Path,
    p2: Path,
    onlyfirst?: boolean,
  ): string[] {
    let intersects: string[] = [];

    intersects = intersects.concat(Path.findPathPointIntersections(p1, p2, onlyfirst));
    if (intersects[0] && onlyfirst) return [intersects[0]];

    intersects = intersects.concat(
      Path.findPathPointBoundaryIntersections(p1, p2, onlyfirst),
    );
    if (intersects[0] && onlyfirst) return [intersects[0]];

    intersects = intersects.filter(duplicates);

    if (!maxesOverlap(p1.getMaxes(), p2.getMaxes())) return intersects;

    const segoverlaps: { bottom: Segment; top: Segment }[] = [];
    for (let bpp = 0; bpp < p1.pathpoints.length; bpp++) {
      for (let tpp = 0; tpp < p2.pathpoints.length; tpp++) {
        const bs = p1.getSegment(bpp);
        const ts = p2.getSegment(tpp);
        if (maxesOverlap(bs.getFastMaxes(), ts.getFastMaxes())) {
          segoverlaps.push({ bottom: bs, top: ts });
        }
      }
    }

    let re: string[] = [];
    for (const overlap of segoverlaps) {
      const result = Segment.findSegmentIntersections(overlap.bottom, overlap.top, 0);
      if (result.length > 0) {
        if (onlyfirst) return [result[0]];
        re = re.concat(result);
      }
    }

    return re.filter(duplicates);
  }

  static findPathPointIntersections(
    p1: Path,
    p2: Path,
    onlyfirst?: boolean,
  ): string[] {
    const re: string[] = [];

    for (let pp1 = 0; pp1 < p1.pathpoints.length; pp1++) {
      for (let pp2 = 0; pp2 < p2.pathpoints.length; pp2++) {
        if (coordsAreEqual(p1.pathpoints[pp1].P, p2.pathpoints[pp2].P, 0.01)) {
          re.push(`${p1.pathpoints[pp1].P.x}/${p1.pathpoints[pp1].P.y}`);
        }
      }
    }

    return re.filter(duplicates);
  }

  static findPathPointBoundaryIntersections(
    p1: Path,
    p2: Path,
    onlyfirst?: boolean,
  ): string[] {
    const re: string[] = [];

    function check(chk: Path, against: Path): void {
      const m = against.getMaxes();
      for (const tpp of chk.pathpoints) {
        if (
          tpp.P.x === m.xmin ||
          tpp.P.x === m.xmax ||
          tpp.P.y === m.ymin ||
          tpp.P.y === m.ymax
        ) {
          re.push(`${tpp.P.x}/${tpp.P.y}`);
        }
      }
    }

    check(p1, p2);
    check(p2, p1);

    return re.filter(duplicates);
  }

  static maxesOverlap(m1: Maxes, m2: Maxes, bx?: 'exclusive' | 'inclusive'): boolean {
    return maxesOverlap(m1, m2, bx);
  }
}
