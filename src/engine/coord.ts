// ---------------------------------------------------------------------------
// Font Studio – Coord class
// ---------------------------------------------------------------------------

import type { CoordData } from './types';
import { round as utilRound } from './functions';

const SNAP_TO = 0;

/**
 * Snap a value to SNAP_TO when it's close enough.
 */
function snapValue(v: number): number {
  return Math.abs(v - SNAP_TO) < 0.000001 ? SNAP_TO : v;
}

/**
 * Coord represents a 2‑D coordinate with optional per‑axis locks.
 */
export class Coord implements CoordData {
  x: number;
  y: number;
  xlock: boolean;
  ylock: boolean;

  constructor(c?: Partial<CoordData>) {
    this.x = c?.x ?? 0;
    this.y = c?.y ?? 0;
    this.xlock = c?.xlock ?? false;
    this.ylock = c?.ylock ?? false;
  }

  // -----------------------------------------------------------------------
  // Static helpers
  // -----------------------------------------------------------------------

  static defaultCoord(): CoordData {
    return { x: 0, y: 0, xlock: false, ylock: false };
  }

  // -----------------------------------------------------------------------
  // Instance methods
  // -----------------------------------------------------------------------

  clone(): Coord {
    return new Coord({ x: this.x, y: this.y, xlock: this.xlock, ylock: this.ylock });
  }

  update(dx: number, dy: number): void {
    if (!this.xlock) this.x += dx;
    if (!this.ylock) this.y += dy;
  }

  setPosition(x: number, y: number): void {
    if (!this.xlock) this.x = x;
    if (!this.ylock) this.y = y;
  }

  /**
   * Rotate this coordinate around an optional centre point.
   *
   * @param deltaRad - rotation in radians
   * @param about    - centre of rotation (defaults to origin)
   * @param snap     - if true, snap to integer grid after rotation
   */
  rotate(deltaRad: number, about?: Coord, snap?: boolean): void {
    if (deltaRad === 0) return;

    const cx = about?.x ?? 0;
    const cy = about?.y ?? 0;

    const dx = this.x - cx;
    const dy = this.y - cy;

    const cos = Math.cos(deltaRad);
    const sin = Math.sin(deltaRad);

    const nx = dx * cos - dy * sin;
    const ny = dx * sin + dy * cos;

    this.x = nx + cx;
    this.y = ny + cy;

    if (snap) {
      this.x = Math.round(this.x);
      this.y = Math.round(this.y);
    }
  }

  round(precision: number = 1000): void {
    this.x = utilRound(this.x, precision);
    this.y = utilRound(this.y, precision);
    this.x = snapValue(this.x);
    this.y = snapValue(this.y);
  }
}
