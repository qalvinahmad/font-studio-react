// ---------------------------------------------------------------------------
// Font Studio – Shape class
// ---------------------------------------------------------------------------

import type { Maxes, ShapeData } from './types';
import type { UIView } from './types';
import { Coord } from './coord';
import { Path } from './path';
import { PathPoint } from './pathpoint';
import { Segment } from './segment';
import { PolySegment } from './polysegment';
import {
  isval,
  clone,
} from './functions';

// ---------------------------------------------------------------------------
// Forward-declared globals (injected by the host app)
// ---------------------------------------------------------------------------
let _GP: any;
let _UI: any;

export function setShapeGlobals(gp: any, ui: any) {
  _GP = gp;
  _UI = ui;
}

// ---------------------------------------------------------------------------
// Shape class
// ---------------------------------------------------------------------------
export class Shape {
  readonly objtype = 'shape' as const;
  name: string;
  path: Path;
  visible: boolean;
  xlock: boolean;
  ylock: boolean;
  wlock: boolean;
  hlock: boolean;
  ratiolock: boolean;

  constructor(oa?: Partial<ShapeData> & { path?: any }) {
    oa = oa || {};
    this.name = oa.name || 'Shape';
    this.path = oa.path instanceof Path
      ? oa.path.clone()
      : new Path(oa.path);
    this.visible = isval(oa.visible) ? oa.visible : true;
    this.xlock = oa.xlock || false;
    this.ylock = oa.ylock || false;
    this.wlock = oa.wlock || false;
    this.hlock = oa.hlock || false;
    this.ratiolock = oa.ratiolock || false;
  }

  // -----------------------------------------------------------------------
  // Cloning
  // -----------------------------------------------------------------------
  clone(): Shape {
    const s = new Shape({
      name: this.name,
      visible: this.visible,
      xlock: this.xlock,
      ylock: this.ylock,
      wlock: this.wlock,
      hlock: this.hlock,
      ratiolock: this.ratiolock,
      path: this.path.clone(),
    } as any);
    return s;
  }

  // -----------------------------------------------------------------------
  // Getters
  // -----------------------------------------------------------------------
  getName(): string {
    return this.name;
  }

  changed(): void {
    this.path.changed();
  }

  // -----------------------------------------------------------------------
  // Drawing
  // -----------------------------------------------------------------------
  drawShape(lctx?: any, _view?: UIView): boolean {
    if (this.visible) {
      if (this.path.maxes.xmax === -1 && _UI?.selectedToolName !== 'newpath') {
        this.calcMaxes();
      }
      this.path.drawPath(lctx, _view);
    }
    return true;
  }

  draw_PathOutline(accent?: string, thickness?: number): void {
    accent = accent || _UI?.colors?.blue || 'rgb(0,170,225)';
    thickness = thickness || 1;
    drawPathOutline(this, accent, thickness);
  }

  draw_BoundingBox(accent?: string, thickness?: number): void {
    accent = accent || _UI?.colors?.blue || 'rgb(0,170,225)';
    thickness = thickness || 1;
    drawBoundingBox(this.path.maxes, accent, thickness);
  }

  draw_BoundingBoxHandles(accent?: string, thickness?: number): void {
    accent = accent || _UI?.colors?.blue || 'rgb(0,170,225)';
    thickness = thickness || 1;
    drawBoundingBoxHandles(this.path.maxes, accent, thickness);
  }

  draw_NonIntegerPoints(): void {
    // Requires canvas context – delegate to host UI
  }

  draw_OverlappingPoints(): void {
    // Requires canvas context – delegate to host UI
  }

  // -----------------------------------------------------------------------
  // Export
  // -----------------------------------------------------------------------
  makeSVG(size?: number, gutter?: number): string {
    size = size || _UI?.thumbsize || 128;
    gutter = gutter || _UI?.thumbgutter || 8;
    const upm = _GP?.projectsettings?.upm || 1000;
    const desc = upm - (_GP?.projectsettings?.ascent || 700);
    const charscale = (size - gutter * 2) / size;
    const gutterscale = (gutter / size) * upm;
    const vbsize = upm - gutter * 2;

    let re = '<svg version="1.1" ';
    re += 'xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ';
    re += `width="${size}" height="${size}" viewBox="0,0,${vbsize},${vbsize}">`;
    re += `<g transform="translate(${gutterscale},${upm - desc - gutterscale / 2}) scale(${charscale},-${charscale})">`;
    re += `<path d="${this.path.getSVGpathData()}"/>`;
    re += '</g></svg>';
    return re;
  }

  genPostScript(lastx: number = 0, lasty: number = 0): { re: string; lastx: number; lasty: number } {
    return this.path
      ? this.path.genPathPostScript(lastx, lasty)
      : { re: '', lastx, lasty };
  }

  makeOpenTypeJSpath(otpath?: any): any {
    return this.path.makeOpenTypeJSpath(otpath);
  }

  getSVGpathData(): string {
    return this.path.getSVGpathData();
  }

  makeSVGpathData(): string {
    return this.path.makeSVGpathData();
  }

  // -----------------------------------------------------------------------
  // Path wrapper functions (ComponentInstance parity)
  // -----------------------------------------------------------------------
  updateShapePosition(dx: number, dy: number, force?: boolean): void {
    this.path.updatePathPosition(dx, dy, force);
  }

  setShapePosition(nx: number | false, ny: number | false, force?: boolean): void {
    this.path.setPathPosition(nx, ny, force);
  }

  updateShapeSize(dx: number, dy: number, ratiolock?: boolean): void {
    this.path.updatePathSize(dx, dy, ratiolock);
  }

  setShapeSize(nx: number | false, ny: number | false, ratiolock?: boolean): void {
    this.path.setPathSize(nx, ny, ratiolock);
  }

  isOverControlPoint(x: number, y: number, nohandles?: boolean): boolean {
    return this.path.isOverControlPoint(x, y, nohandles);
  }

  findWinding(secondtry?: boolean): number {
    return this.path.findWinding(secondtry);
  }

  reverseWinding(): void {
    this.path.reverseWinding();
  }

  flipEW(mid?: number): void {
    this.path.flipEW(mid);
  }

  flipNS(mid?: number): void {
    this.path.flipNS(mid);
  }

  rotate(deltaRad: number, about?: Coord, snap?: boolean): void {
    about = about || this.getCenter();
    this.path.rotate(deltaRad, about, snap);
  }

  getCenter(): Coord {
    const m = this.getMaxes();
    return new Coord({
      x: (m.xmax - m.xmin) / 2 + m.xmin,
      y: (m.ymax - m.ymin) / 2 + m.ymin,
    });
  }

  getMaxes(): Maxes {
    return this.path.getMaxes();
  }

  calcMaxes(): void {
    this.path.calcMaxes();
  }

  getPath(): Path {
    return this.path.clone();
  }

  getSegment(num: number): Segment {
    return this.path.getSegment(num);
  }

  getPolySegment(): PolySegment {
    return this.path.getPolySegment();
  }

  roundAll(precision: number = 1000): void {
    this.path.roundAll(precision);
  }

  // -----------------------------------------------------------------------
  // Hit testing
  // -----------------------------------------------------------------------
  isHere(px: number, py: number): boolean {
    const ctx = _UI?.glypheditctx;
    if (ctx) {
      return this.path.isHere(px, py, ctx);
    }
    // Fallback: bounding box check
    const m = this.path.getMaxes();
    return px >= m.xmin && px <= m.xmax && py >= m.ymin && py <= m.ymax;
  }

  isOverBoundingBoxHandle(px: number, py: number): string | false {
    return isOverBoundingBoxHandleTest(px, py, this.path.maxes);
  }

  // -----------------------------------------------------------------------
  // Self-overlap resolution
  // -----------------------------------------------------------------------
  resolveSelfOverlaps(): Shape[] {
    const polyseg = this.path.getPolySegment();
    const ix = polyseg.findIntersections();
    if (ix.length === 0) return [this.clone()];

    const segnum = polyseg.segments.length;
    const threshold = 0.01;
    polyseg.splitSegmentsAtProvidedIntersections(ix, threshold);
    if (segnum === polyseg.segments.length) return [this.clone()];

    polyseg.removeZeroLengthSegments();
    polyseg.removeDuplicateSegments();
    polyseg.removeSegmentsOverlappingShape(this);
    polyseg.removeRedundantSegments();
    polyseg.removeNonConnectingSegments();

    const resegs = polyseg.stitchSegmentsTogether();
    const reshapes: Shape[] = [];
    for (const psn of resegs) {
      if (psn.segments.length > 1) {
        reshapes.push(new Shape({ name: this.name, path: psn.getPath() } as any));
      }
    }
    return reshapes.length ? reshapes : [this.clone()];
  }

  // -----------------------------------------------------------------------
  // Debug
  // -----------------------------------------------------------------------
  drawSegments(): void {
    const segs = this.path.getPolySegment();
    segs.slowlyDrawSegments();
  }
}

// ---------------------------------------------------------------------------
// Canvas drawing helpers
// ---------------------------------------------------------------------------
function drawPathOutline(shape: Shape, accent: string, thickness: number): void {
  const path = shape.path;
  if (!path.pathpoints.length) return;
  const ctx = _UI?.glypheditctx;
  if (!ctx) return;
  ctx.strokeStyle = accent;
  ctx.lineWidth = thickness;
  ctx.beginPath();
  for (let i = 0; i < path.pathpoints.length; i++) {
    const pp = path.pathpoints[i];
    const next = path.pathpoints[(i + 1) % path.pathpoints.length];
    ctx.moveTo(pp.P.x, -pp.P.y);
    ctx.bezierCurveTo(pp.H2.x, -pp.H2.y, next.H1.x, -next.H1.y, next.P.x, -next.P.y);
  }
  ctx.stroke();
  ctx.closePath();
}

function drawBoundingBox(maxes: Maxes, accent: string, thickness: number): void {
  const ctx = _UI?.glypheditctx;
  if (!ctx) return;
  const w = maxes.xmax - maxes.xmin;
  const h = maxes.ymax - maxes.ymin;
  ctx.strokeStyle = accent;
  ctx.lineWidth = thickness;
  ctx.strokeRect(maxes.xmin, -maxes.ymax, w, h);
}

function drawBoundingBoxHandles(maxes: Maxes, accent: string, _thickness: number): void {
  const ctx = _UI?.glypheditctx;
  if (!ctx) return;
  const handleSize = 6;
  const corners = [
    { x: maxes.xmin, y: maxes.ymin },
    { x: maxes.xmax, y: maxes.ymin },
    { x: maxes.xmax, y: maxes.ymax },
    { x: maxes.xmin, y: maxes.ymax },
  ];
  ctx.fillStyle = accent;
  for (const c of corners) {
    ctx.fillRect(c.x - handleSize / 2, -c.y - handleSize / 2, handleSize, handleSize);
  }
}

function isOverBoundingBoxHandleTest(px: number, py: number, maxes: Maxes): string | false {
  const handleSize = 10;
  const corners: { x: number; y: number; label: string }[] = [
    { x: maxes.xmin, y: maxes.ymin, label: 'nw' },
    { x: maxes.xmax, y: maxes.ymin, label: 'ne' },
    { x: maxes.xmax, y: maxes.ymax, label: 'se' },
    { x: maxes.xmin, y: maxes.ymax, label: 'sw' },
  ];
  for (const c of corners) {
    if (Math.abs(px - c.x) < handleSize && Math.abs(py + c.y) < handleSize) {
      return c.label;
    }
  }
  return false;
}

// ---------------------------------------------------------------------------
// Static helper functions
// ---------------------------------------------------------------------------
function rectPathFromMaxes(maxes: Maxes | false): Path {
  let lx = 0, ty = 700, rx = 100, by = 0;
  if (maxes) {
    lx = maxes.xmin;
    ty = maxes.ymax;
    rx = maxes.xmax;
    by = maxes.ymin;
  }
  const qw = Math.round((rx - lx) / 4);
  const qh = Math.round((ty - by) / 4);

  const patharr: PathPoint[] = [
    new PathPoint({ P: new Coord({ x: lx, y: ty }), H1: new Coord({ x: lx, y: ty - qh }), H2: new Coord({ x: lx + qw, y: ty }) }),
    new PathPoint({ P: new Coord({ x: rx, y: ty }), H1: new Coord({ x: rx - qw, y: ty }), H2: new Coord({ x: rx, y: ty - qh }) }),
    new PathPoint({ P: new Coord({ x: rx, y: by }), H1: new Coord({ x: rx, y: by + qh }), H2: new Coord({ x: rx - qw, y: by }) }),
    new PathPoint({ P: new Coord({ x: lx, y: by }), H1: new Coord({ x: lx + qw, y: by }), H2: new Coord({ x: lx, y: by + qh }) }),
  ];

  return new Path({
    pathpoints: patharr,
    maxes: { xmin: lx, xmax: rx, ymin: by, ymax: ty },
  });
}

export { rectPathFromMaxes };

export function ovalPathFromMaxes(maxes?: Partial<Maxes>): Path {
  const lx = maxes?.xmin ?? 0;
  const ty = maxes?.ymax ?? (_GP?.projectsettings?.xheight || 500);
  const rx = maxes?.xmax ?? (_GP?.projectsettings?.xheight || 500);
  const by = maxes?.ymin ?? 0;

  const hw = Math.round((rx - lx) / 2);
  const hh = Math.round((ty - by) / 2);
  const hwd = Math.round(hw * 0.448);
  const hhd = Math.round(hh * 0.448);

  const patharr: PathPoint[] = [
    new PathPoint({ P: new Coord({ x: lx + hw, y: ty }), H1: new Coord({ x: lx + hwd, y: ty }), H2: new Coord({ x: rx - hwd, y: ty }), type: 'symmetric' }),
    new PathPoint({ P: new Coord({ x: rx, y: by + hh }), H1: new Coord({ x: rx, y: ty - hhd }), H2: new Coord({ x: rx, y: by + hhd }), type: 'symmetric' }),
    new PathPoint({ P: new Coord({ x: lx + hw, y: by }), H1: new Coord({ x: rx - hwd, y: by }), H2: new Coord({ x: lx + hwd, y: by }), type: 'symmetric' }),
    new PathPoint({ P: new Coord({ x: lx, y: by + hh }), H1: new Coord({ x: lx, y: by + hhd }), H2: new Coord({ x: lx, y: ty - hhd }), type: 'symmetric' }),
  ];

  return new Path({ pathpoints: patharr });
}

export function addShape(newshape?: Shape): Shape {
  if (!newshape) {
    newshape = new Shape({});
    newshape.name = 'Shape ' + ((_UI?.selectedShapes?.length || 0) + 1);
  }
  return newshape;
}

export function addBasicShape(type: 'rect' | 'oval'): Shape {
  const hd = 50, th = 500, tw = 300;
  const newshape = new Shape({});
  let shapetype = 'Rectangle ';

  if (type === 'oval') {
    newshape.path = new Path({
      pathpoints: [
        new PathPoint({ P: new Coord({ x: 0, y: th / 2 }), H1: new Coord({ x: 0, y: hd }), H2: new Coord({ x: 0, y: th - hd }), type: 'symmetric' }),
        new PathPoint({ P: new Coord({ x: tw / 2, y: th }), H1: new Coord({ x: hd, y: th }), H2: new Coord({ x: tw - hd, y: th }), type: 'symmetric' }),
        new PathPoint({ P: new Coord({ x: tw, y: th / 2 }), H1: new Coord({ x: tw, y: th - hd }), H2: new Coord({ x: tw, y: hd }), type: 'symmetric' }),
        new PathPoint({ P: new Coord({ x: tw / 2, y: 0 }), H1: new Coord({ x: tw - hd, y: 0 }), H2: new Coord({ x: hd, y: 0 }), type: 'symmetric' }),
      ],
    });
    shapetype = 'Oval ';
  } else {
    newshape.path = new Path({
      pathpoints: [
        new PathPoint({ P: new Coord({ x: 0, y: 0 }), H1: new Coord({ x: hd, y: 0 }), H2: new Coord({ x: 0, y: hd }) }),
        new PathPoint({ P: new Coord({ x: 0, y: th }), H1: new Coord({ x: 0, y: th - hd }), H2: new Coord({ x: hd, y: th }) }),
        new PathPoint({ P: new Coord({ x: tw, y: th }), H1: new Coord({ x: tw - hd, y: th }), H2: new Coord({ x: tw, y: th - hd }) }),
        new PathPoint({ P: new Coord({ x: tw, y: 0 }), H1: new Coord({ x: tw, y: hd }), H2: new Coord({ x: tw - hd, y: 0 }) }),
      ],
    });
  }
  newshape.name = shapetype + ((_UI?.selectedShapes?.length || 0) + 1);
  return newshape;
}

export function combineShapes(shapes: Shape[], donttoast?: boolean, dontresolveoverlaps?: boolean): Shape[] | false {
  if (shapes.length <= 1) return false;

  if (shapes.length === 2) {
    const tempshapes = combineTwoShapes(shapes[0], shapes[1]);
    if (!tempshapes) {
      if (!donttoast) console.log('The selected shapes do not have overlapping paths.');
      return false;
    }
    return [tempshapes];
  }

  // Sort by winding
  const tempshapes = clone(shapes, ['parentpath', '_cache', 'maxes']) as Shape[];
  tempshapes.sort((a, b) => a.path.getWinding() - b.path.getWinding());

  let looping = true;
  let count = 0;
  while (looping && count < 20) {
    looping = false;
    const lr = singlePass(tempshapes);
    looping = lr.didstuff;
    if (!looping && count === 0) {
      if (!donttoast) console.log('The selected shapes do not have overlapping paths.');
      return false;
    }
    count++;
  }

  const newshapes: Shape[] = [];
  if (dontresolveoverlaps) {
    return tempshapes;
  }

  for (const ts of tempshapes) {
    newshapes.push(...ts.resolveSelfOverlaps());
  }
  return newshapes;
}

function singlePass(arr: Shape[]): { arr: Shape[]; didstuff: boolean } {
  const newarr: Shape[] = [];
  let didstuff = false;

  for (let outer = 0; outer < arr.length; outer++) {
    for (let inner = 0; inner < arr.length; inner++) {
      if (outer !== inner && arr[outer] && arr[inner]) {
        const re = combineTwoShapes(arr[outer], arr[inner]);
        if (re !== false) {
          newarr.push(re);
          didstuff = true;
          arr[outer] = false as any;
          arr[inner] = false as any;
        }
      }
    }
  }

  for (const v of arr) {
    if (v) newarr.push(v);
  }

  return { arr: newarr, didstuff };
}

export function combineTwoShapes(shape1: Shape, shape2: Shape): Shape | false {
  const intersections = findPathIntersections(shape1.path, shape2.path);
  if (intersections.length < 1) return false;

  const ix = intersections[0];

  // Find closest points on each shape to the intersection
  let p1result = shape1.path.getClosestPointOnCurve(ix);
  let p2result = shape2.path.getClosestPointOnCurve(ix);
  if (!p1result || !p2result) return false;

  const p1 = shape1.path.insertPathPoint(p1result.split, p1result.point);
  const p2 = shape2.path.insertPathPoint(p2result.split, p2result.point);

  if (!p1 || !p2) return false;

  (p1 as any).customid = 'overlap';
  (p2 as any).customid = 'overlap';

  function getPointsBeforeOverlap(path: Path) {
    const re: PathPoint[] = [];
    for (const pp of path.pathpoints) {
      if ((pp as any).customid !== 'overlap') {
        re.push(pp.clone());
      } else {
        return { points: re, overlap: pp.clone() };
      }
    }
    return { points: re, overlap: path.pathpoints[0]?.clone() };
  }

  function getPointsAfterOverlap(path: Path) {
    const re: PathPoint[] = [];
    for (let pp = 0; pp < path.pathpoints.length; pp++) {
      if ((path.pathpoints[pp] as any).customid === 'overlap') {
        const ov = path.pathpoints[pp].clone();
        for (let pa = pp + 1; pa < path.pathpoints.length; pa++) {
          re.push(path.pathpoints[pa].clone());
        }
        return { points: re, overlap: ov };
      }
    }
    return { points: re, overlap: path.pathpoints[0]?.clone() };
  }

  const s1h1 = getPointsBeforeOverlap(shape1.path);
  const s1h2 = getPointsAfterOverlap(shape1.path);
  const s2h1 = getPointsBeforeOverlap(shape2.path);
  const s2h2 = getPointsAfterOverlap(shape2.path);

  const newpoints: PathPoint[] = [];
  newpoints.push(...s1h1.points);
  newpoints.push(new PathPoint({
    P: s1h1.overlap.P.clone(),
    H1: s1h1.overlap.H1.clone(),
    H2: s2h1.overlap.H2.clone(),
    type: 'corner',
    useh1: s1h1.overlap.useh1,
    useh2: s2h1.overlap.useh2,
  }));
  newpoints.push(...s2h2.points);
  newpoints.push(...s2h1.points);
  newpoints.push(new PathPoint({
    P: s2h1.overlap.P.clone(),
    H1: s2h1.overlap.H1.clone(),
    H2: s1h2.overlap.H2.clone(),
    type: 'corner',
    useh1: s2h1.overlap.useh1,
    useh2: s1h2.overlap.useh2,
  }));
  newpoints.push(...s1h2.points);

  return new Shape({ name: shape1.name, path: { pathpoints: newpoints } } as any);
}

export function getClickedShape(x: number, y: number, shapes: Shape[]): Shape | false {
  for (let j = shapes.length - 1; j >= 0; j--) {
    if (shapes[j].isHere(x, y)) return shapes[j];
  }
  return false;
}

export function isOverShape(x: number, y: number, shapes: Shape[]): boolean {
  for (let j = shapes.length - 1; j >= 0; j--) {
    if (shapes[j].isHere(x, y)) return true;
  }
  return false;
}

// Placeholder – real implementation needs full path intersection engine
function findPathIntersections(_path1: Path, _path2: Path): Coord[] {
  return [];
}
