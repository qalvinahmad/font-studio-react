// ---------------------------------------------------------------------------
// Font Studio – PathPoint class
// ---------------------------------------------------------------------------

import type { PathPointData, UIView } from './types';
import { Coord } from './coord';
import { calculateAngle, calculateLength } from './functions';

/**
 * PathPoint wraps the data for a single on‑curve / off‑curve point in a path,
 * including its two bezier handles and type metadata.
 */
export class PathPoint implements PathPointData {
  P: Coord;
  H1: Coord;
  H2: Coord;
  Q?: Coord;
  type: 'corner' | 'flat' | 'symmetric';
  useh1: boolean;
  useh2: boolean;
  parentpath?: PathPointData['parentpath'];

  constructor(d: Partial<PathPointData>) {
    this.P = new Coord(d.P);
    this.H1 = new Coord(d.H1);
    this.H2 = new Coord(d.H2);
    if (d.Q) this.Q = new Coord(d.Q);
    this.type = d.type ?? 'corner';
    this.useh1 = d.useh1 ?? true;
    this.useh2 = d.useh2 ?? true;
    this.parentpath = d.parentpath;
  }

  // -----------------------------------------------------------------------
  // Cloning
  // -----------------------------------------------------------------------

  clone(): PathPoint {
    const pp = new PathPoint({
      P: { x: this.P.x, y: this.P.y, xlock: this.P.xlock, ylock: this.P.ylock },
      H1: { x: this.H1.x, y: this.H1.y, xlock: this.H1.xlock, ylock: this.H1.ylock },
      H2: { x: this.H2.x, y: this.H2.y, xlock: this.H2.xlock, ylock: this.H2.ylock },
      Q: this.Q ? { x: this.Q.x, y: this.Q.y, xlock: this.Q.xlock, ylock: this.Q.ylock } : undefined,
      type: this.type,
      useh1: this.useh1,
      useh2: this.useh2,
    });
    return pp;
  }

  // -----------------------------------------------------------------------
  // Position getters
  // -----------------------------------------------------------------------

  getPosition(): Coord { return this.P; }
  getH1(): Coord { return this.H1; }
  getH2(): Coord { return this.H2; }

  getPx(): number { return this.P.x; }
  getPy(): number { return this.P.y; }
  getH1x(): number { return this.H1.x; }
  getH1y(): number { return this.H1.y; }
  getH2x(): number { return this.H2.x; }
  getH2y(): number { return this.H2.y; }

  // -----------------------------------------------------------------------
  // Angle / length helpers
  // -----------------------------------------------------------------------

  getH1Angle(): number {
    return calculateAngle(this.H1, this.P);
  }

  getH2Angle(): number {
    return calculateAngle(this.H2, this.P);
  }

  getH1Length(): number {
    return calculateLength(this.H1, this.P);
  }

  getH2Length(): number {
    return calculateLength(this.H2, this.P);
  }

  // -----------------------------------------------------------------------
  // Position setters (with lock handling)
  // -----------------------------------------------------------------------

  /**
   * Set the position of P, H1, or H2 absolutely.
   *
   * @param cp  - 'P' | 'H1' | 'H2'
   * @param nx  - target x
   * @param ny  - target y
   */
  setPathPointPosition(cp: 'P' | 'H1' | 'H2', nx: number, ny: number): void {
    const c = cp === 'P' ? this.P : cp === 'H1' ? this.H1 : this.H2;
    c.setPosition(nx, ny);
  }

  /**
   * Move P, H1, or H2 by a delta. When `single` is true only the requested
   * handle moves; otherwise the other handle is mirrored to preserve shape.
   *
   * @param cp     - which control point to move
   * @param dx     - delta x
   * @param dy     - delta y
   * @param force  - ignore locks
   * @param ev     - unused, kept for API compat
   * @param single - only move the specified handle
   */
  updatePathPointPosition(
    cp: 'P' | 'H1' | 'H2',
    dx: number,
    dy: number,
    force?: boolean,
    ev?: unknown,
    single?: boolean,
  ): void {
    const tgt = cp === 'P' ? this.P : cp === 'H1' ? this.H1 : this.H2;

    if (force) {
      tgt.xlock = false;
      tgt.ylock = false;
    }

    tgt.update(dx, dy);

    if (cp === 'P') {
      this.H1.update(dx, dy);
      this.H2.update(dx, dy);
      return;
    }

    if (!single) {
      const opp = cp === 'H1' ? this.H2 : this.H1;
      if (this.type === 'symmetric') {
        opp.x = tgt.x;
        opp.y = tgt.y;
      } else if (this.type === 'flat') {
        const angle = calculateAngle(tgt, this.P);
        const len = calculateLength(opp, this.P);
        opp.x = this.P.x + Math.cos(angle) * len;
        opp.y = this.P.y + Math.sin(angle) * len;
      }
    }
  }

  // -----------------------------------------------------------------------
  // Type conversions
  // -----------------------------------------------------------------------

  makeSymmetric(hold?: 'H1' | 'H2'): void {
    if (!hold) hold = 'H2';

    const src = hold === 'H1' ? this.H1 : this.H2;
    this.H1.x = src.x;
    this.H1.y = src.y;
    this.H2.x = src.x;
    this.H2.y = src.y;
    this.type = 'symmetric';
  }

  makeFlat(hold?: 'H1' | 'H2'): void {
    if (!hold) hold = 'H2';

    const src = hold === 'H1' ? this.H1 : this.H2;
    const dst = hold === 'H1' ? this.H2 : this.H1;

    const angle = calculateAngle(src, this.P);
    const len = calculateLength(dst, this.P);

    dst.x = this.P.x + Math.cos(angle) * len;
    dst.y = this.P.y + Math.sin(angle) * len;
    this.type = 'flat';
  }

  isFlat(): boolean {
    const a1 = this.getH1Angle();
    const a2 = this.getH2Angle();
    const diff = Math.abs(a1 - a2);
    return Math.abs(diff - Math.PI) < 0.01 || Math.abs(diff + Math.PI) < 0.01;
  }

  // -----------------------------------------------------------------------
  // Handle toggles
  // -----------------------------------------------------------------------

  toggleUseHandle(h: 'H1' | 'H2'): void {
    if (h === 'H1') this.useh1 = !this.useh1;
    else this.useh2 = !this.useh2;
  }

  resetHandles(): void {
    const handleLength = 50;
    this.H1.x = this.P.x - handleLength;
    this.H1.y = this.P.y;
    this.H2.x = this.P.x + handleLength;
    this.H2.y = this.P.y;
  }

  // -----------------------------------------------------------------------
  // Index in parent path
  // -----------------------------------------------------------------------

  getPointNum(): number {
    if (!this.parentpath) return -1;
    return this.parentpath.pathpoints.indexOf(this as PathPointData);
  }

  // -----------------------------------------------------------------------
  // Transform
  // -----------------------------------------------------------------------

  rotate(deltaRad: number, about?: Coord, snap?: boolean): void {
    const centre = about ?? new Coord({ x: 0, y: 0 });
    this.P.rotate(deltaRad, centre, snap);
    this.H1.rotate(deltaRad, centre, snap);
    this.H2.rotate(deltaRad, centre, snap);
    if (this.Q) this.Q.rotate(deltaRad, centre, snap);
  }

  round(precision?: number): void {
    this.P.round(precision);
    this.H1.round(precision);
    this.H2.round(precision);
    if (this.Q) this.Q.round(precision);
  }

  // -----------------------------------------------------------------------
  // Canvas drawing
  // -----------------------------------------------------------------------

  drawPoint(
    ctx: CanvasRenderingContext2D,
    view: UIView,
    selected: boolean,
    previewpoint?: boolean,
  ): void {
    const px = this.P.x * view.dz + view.dx;
    const py = this.P.y * view.dz + view.dy;
    const size = 8;

    ctx.save();
    ctx.fillStyle = selected ? '#4A90D9' : previewpoint ? '#D94A4A' : '#999999';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    ctx.rect(px - size / 2, py - size / 2, size, size);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  drawHandles(
    ctx: CanvasRenderingContext2D,
    view: UIView,
    selected: boolean,
  ): void {
    if (!selected) return;

    const px = this.P.x * view.dz + view.dx;
    const py = this.P.y * view.dz + view.dy;

    const drawHandle = (cx: number, cy: number, useHandle: boolean) => {
      if (!useHandle) return;
      const hx = cx * view.dz + view.dx;
      const hy = cy * view.dz + view.dy;

      ctx.save();
      ctx.strokeStyle = '#4A90D9';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(hx, hy);
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(hx, hy, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    drawHandle(this.H1.x, this.H1.y, this.useh1);
    drawHandle(this.H2.x, this.H2.y, this.useh2);
  }
}
