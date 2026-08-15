// ---------------------------------------------------------------------------
// Font Studio – ComponentInstance class
// ---------------------------------------------------------------------------

import type { ComponentInstanceData, Maxes } from './types';
import { Coord } from './coord';
import { Shape } from './shape';
import { Glyph, getGlyphStatic } from './glyph';

// ---------------------------------------------------------------------------
// Forward-declared globals
// ---------------------------------------------------------------------------
let _GP: any;
let _UI: any;

export function setComponentInstanceGlobals(gp: any, ui: any) {
  _GP = gp;
  _UI = ui;
}

// ---------------------------------------------------------------------------
// ComponentInstance class
// ---------------------------------------------------------------------------
export class ComponentInstance {
  readonly objtype = 'componentinstance' as const;
  link: string;
  name: string;
  translatex: number;
  translatey: number;
  scalew: number;
  scaleh: number;
  flipew: boolean;
  flipns: boolean;
  reversewinding: boolean;
  rotation: number;
  rotatefirst: boolean;
  visible: boolean;
  xlock: boolean;
  ylock: boolean;
  wlock: boolean;
  hlock: boolean;
  ratiolock: boolean;
  cache: { transformedglyph?: Glyph | false };

  constructor(oa?: Partial<ComponentInstanceData> & { cache?: any }) {
    oa = oa || {};
    this.link = oa.link || getFirstComponentID();
    this.name = oa.name || 'Component Instance';
    this.translatex = parseFloat(String(oa.translatex)) || 0;
    this.translatey = parseFloat(String(oa.translatey)) || 0;
    this.scalew = parseFloat(String(oa.scalew)) || 0;
    this.scaleh = parseFloat(String(oa.scaleh)) || 0;
    this.flipew = oa.flipew || false;
    this.flipns = oa.flipns || false;
    this.reversewinding = oa.reversewinding || false;
    this.rotation = oa.rotation || 0;
    this.rotatefirst = oa.rotatefirst || false;
    this.visible = isval(oa.visible) ? oa.visible : true;
    this.xlock = oa.xlock || false;
    this.ylock = oa.ylock || false;
    this.wlock = oa.wlock || false;
    this.hlock = oa.hlock || false;
    this.ratiolock = oa.ratiolock || false;
    this.cache = { transformedglyph: oa.cache?.transformedglyph || false };
  }

  // -----------------------------------------------------------------------
  // Cloning
  // -----------------------------------------------------------------------
  clone(): ComponentInstance {
    return new ComponentInstance({
      link: this.link,
      name: this.name,
      translatex: this.translatex,
      translatey: this.translatey,
      scalew: this.scalew,
      scaleh: this.scaleh,
      flipew: this.flipew,
      flipns: this.flipns,
      reversewinding: this.reversewinding,
      rotation: this.rotation,
      rotatefirst: this.rotatefirst,
      visible: this.visible,
      xlock: this.xlock,
      ylock: this.ylock,
      wlock: this.wlock,
      hlock: this.hlock,
      ratiolock: this.ratiolock,
    });
  }

  // -----------------------------------------------------------------------
  // Getters
  // -----------------------------------------------------------------------
  getName(): string {
    return this.name;
  }

  changed(): void {
    this.cache = {};
  }

  // -----------------------------------------------------------------------
  // Transformed glyph resolution
  // -----------------------------------------------------------------------
  getTransformedGlyph(dontusecache?: boolean): Glyph | false {
    if (this.cache.transformedglyph && !dontusecache) {
      return this.cache.transformedglyph;
    }

    const g = convertComponentInstanceToGlyph(this.link);
    if (!g) {
      console.warn(`Tried to get Component: ${this.link} but it doesn't exist.`);
      return false;
    }

    const hasTransforms =
      this.translatex || this.translatey || this.scalew || this.scaleh ||
      this.flipew || this.flipns || this.reversewinding || this.rotation;

    if (hasTransforms) {
      if (this.rotatefirst) g.rotate(-1 * degToRad(this.rotation), g.getCenter());
      if (this.flipew) g.flipEW();
      if (this.flipns) g.flipNS();
      g.updateGlyphPosition(this.translatex, this.translatey, true);
      g.updateGlyphSize(this.scalew, this.scaleh, false);
      if (this.reversewinding) g.reverseWinding();
      if (!this.rotatefirst) g.rotate(-1 * degToRad(this.rotation), g.getCenter());
    }

    g.changed();
    this.cache.transformedglyph = g;
    return g;
  }

  // -----------------------------------------------------------------------
  // Shape-parity drawing methods
  // -----------------------------------------------------------------------
  drawShape(lctx?: any, view?: any): boolean {
    const g = this.getTransformedGlyph();
    if (!g) return false;
    let failed = false;

    for (const shape of g.shapes) {
      const drew = shape.drawShape(lctx, view);
      failed = failed || !drew;
    }
    return !failed;
  }

  draw_PathOutline(accent?: string, thickness?: number): void {
    accent = accent || _UI?.colors?.green || 'rgb(0,170,0)';
    thickness = thickness || 1;
    const g = this.getTransformedGlyph();
    if (!g) return;
    for (const shape of g.shapes) {
      if (shape instanceof Shape) shape.draw_PathOutline(accent, thickness);
    }
  }

  draw_BoundingBox(accent?: string, thickness?: number): void {
    const maxes = this.getMaxes();
    const ctx = _UI?.glypheditctx;
    if (!ctx) return;
    const w = maxes.xmax - maxes.xmin;
    const h = maxes.ymax - maxes.ymin;
    ctx.strokeStyle = accent || _UI?.colors?.green || 'rgb(0,170,0)';
    ctx.lineWidth = thickness || 1;
    ctx.strokeRect(maxes.xmin, -maxes.ymax, w, h);
  }

  draw_BoundingBoxHandles(accent?: string, thickness?: number): void {
    const maxes = this.getMaxes();
    const ctx = _UI?.glypheditctx;
    if (!ctx) return;
    const handleSize = 6;
    const corners = [
      { x: maxes.xmin, y: maxes.ymin },
      { x: maxes.xmax, y: maxes.ymin },
      { x: maxes.xmax, y: maxes.ymax },
      { x: maxes.xmin, y: maxes.ymax },
    ];
    ctx.fillStyle = accent || _UI?.colors?.green || 'rgb(0,170,0)';
    for (const c of corners) {
      ctx.fillRect(c.x - handleSize / 2, -c.y - handleSize / 2, handleSize, handleSize);
    }
  }

  draw_NonIntegerPoints(): void {
    const g = this.getTransformedGlyph();
    if (!g) return;
    for (const shape of g.shapes) {
      if (shape instanceof Shape) shape.draw_NonIntegerPoints();
    }
  }

  draw_OverlappingPoints(): void {
    const g = this.getTransformedGlyph();
    if (!g) return;
    for (const shape of g.shapes) {
      if (shape instanceof Shape) shape.draw_OverlappingPoints();
    }
  }

  // -----------------------------------------------------------------------
  // Position / Size
  // -----------------------------------------------------------------------
  updateShapePosition(dx: number, dy: number, _force?: boolean): void {
    dx = parseFloat(String(dx)) || 0;
    dy = parseFloat(String(dy)) || 0;
    this.translatex = 1 * this.translatex + dx;
    this.translatey = 1 * this.translatey + dy;
    this.changed();
  }

  setShapePosition(nx: number | false, ny: number | false, _force?: boolean): void {
    const linkedGlyph = getGlyphStatic(this.link);
    const ogm = linkedGlyph ? linkedGlyph.getMaxes() : { xmin: 0, ymax: 0, xmax: 0, ymin: 0 };
    nx = parseFloat(String(nx));
    ny = parseFloat(String(ny));
    if (!isNaN(nx as number)) this.translatex = (nx as number) - ogm.xmin;
    if (!isNaN(ny as number)) this.translatey = (ny as number) - ogm.ymax;
    this.changed();
  }

  updateShapeSize(dw: number, dh: number, ratiolock?: boolean): void {
    if (dw !== false) dw = parseFloat(String(dw)) || 0;
    if (dh !== false) dh = parseFloat(String(dh)) || 0;

    if (ratiolock) {
      const tg = this.getTransformedGlyph();
      if (tg) {
        const tm = tg.getMaxes();
        const w = tm.xmax - tm.xmin || 1;
        const h = tm.ymax - tm.ymin || 1;
        if (Math.abs(dw as number) > Math.abs(dh as number)) {
          dh = (dw as number) * (h / w);
        } else {
          dw = (dh as number) * (w / h);
        }
      }
    }

    this.scalew = 1 * this.scalew + (dw as number);
    this.scaleh = 1 * this.scaleh + (dh as number);
    if (this.rotation === 0) this.rotatefirst = false;
    this.changed();
  }

  setShapeSize(nw: number | false, nh: number | false, ratiolock?: boolean): void {
    const og = getGlyphStatic(this.link)?.getMaxes() || { xmin: 0, ymax: 0 };
    const dx = nw !== false ? (nw as number) * 1 - og.xmin : 0;
    const dy = nh !== false ? (nh as number) * 1 - og.ymax : 0;
    this.updateShapePosition(dx, dy, ratiolock);
  }

  getWidth(): number {
    const g = this.getTransformedGlyph();
    if (!g) return 0;
    const m = g.getMaxes();
    return m.xmax - m.xmin;
  }

  getHeight(): number {
    const g = this.getTransformedGlyph();
    if (!g) return 0;
    const m = g.getMaxes();
    return m.ymax - m.ymin;
  }

  // -----------------------------------------------------------------------
  // Flip / Rotate
  // -----------------------------------------------------------------------
  flipEW(mid?: number): void {
    this.flipew = !this.flipew;
    if (mid) {
      const g = this.getTransformedGlyph();
      if (g) {
        const m = g.getMaxes();
        this.translatex += mid - m.xmax + mid - m.xmin;
      }
    }
    if (this.rotation === 0) this.rotatefirst = false;
    this.changed();
  }

  flipNS(mid?: number): void {
    this.flipns = !this.flipns;
    if (mid) {
      const g = this.getTransformedGlyph();
      if (g) {
        const m = g.getMaxes();
        this.translatey += mid - m.ymax + mid - m.ymin;
      }
    }
    if (this.rotation === 0) this.rotatefirst = false;
    this.changed();
  }

  rotate(deltaRad: number, _about?: Coord, snap?: boolean): void {
    const deltaDeg = radToDeg(deltaRad);
    this.rotation = validateNiceAngle(this.rotation + deltaDeg);
    if (snap) this.rotation = Math.round(this.rotation);
    this.rotation *= -1;
    if (this.scaleh === 0 && this.scalew === 0 && !this.flipew && !this.flipns) {
      this.rotatefirst = true;
    }
    this.changed();
  }

  getCenter(): Coord {
    const g = this.getTransformedGlyph();
    return g ? g.getCenter() : new Coord();
  }

  getMaxes(): Maxes {
    const g = this.getTransformedGlyph();
    if (g) return g.getMaxes();
    console.warn(`Component Instance ${this.link} was not found, getMaxes returning mins.`);
    return makeUIMins();
  }

  calcMaxes(): Maxes {
    const g = this.getTransformedGlyph();
    return g ? g.calcGlyphMaxes() : this.getMaxes();
  }

  reverseWinding(): void {
    this.reversewinding = !this.reversewinding;
    this.changed();
  }

  // -----------------------------------------------------------------------
  // Hit testing
  // -----------------------------------------------------------------------
  isHere(px: number, py: number): boolean {
    const g = this.getTransformedGlyph();
    return g ? g.isHere(px, py) : false;
  }

  isOverControlPoint(_x: number, _y: number, _nohandles?: boolean): boolean {
    return false;
  }

  isOverBoundingBoxHandle(px: number, py: number): string | false {
    const maxes = this.getMaxes();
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

  findWinding(): boolean {
    return false;
  }

  // -----------------------------------------------------------------------
  // Export
  // -----------------------------------------------------------------------
  makeSVG(): string {
    const g = this.getTransformedGlyph();
    return g ? g.getSVGpathData() : '';
  }

  genPostScript(lastx: number = 0, lasty: number = 0): { re: string; lastx: number; lasty: number } {
    const g = this.getTransformedGlyph();
    if (!g) return { re: '', lastx, lasty };
    let re = '';
    for (const shape of g.shapes) {
      const part = shape.genPostScript(lastx, lasty);
      lastx = part.lastx;
      lasty = part.lasty;
      re += part.re;
    }
    return { re, lastx, lasty };
  }

  makeOpenTypeJSpath(otpath?: any): any {
    const g = this.getTransformedGlyph();
    return g ? g.makeOpenTypeJSpath(otpath) : otpath;
  }

  getSVGpathData(): string {
    const g = this.getTransformedGlyph();
    return g ? g.getSVGpathData() : '';
  }

  makeSVGpathData(): string {
    const g = this.getTransformedGlyph();
    return g ? g.getSVGpathData() : '';
  }

  roundAll(_precision?: number): void {
    // no-op for component instances
  }
}

// ---------------------------------------------------------------------------
// Static functions
// ---------------------------------------------------------------------------
export function convertComponentInstanceToGlyph(gid: string): Glyph | false {
  if (!_GP) return false;

  const og = getGlyphStatic(gid, true);
  if (!og) return false;

  const cloned = og.clone();
  const newshapes: (Shape | ComponentInstance)[] = [];

  if (cloned.shapes) {
    for (const s of cloned.shapes) {
      if (s instanceof ComponentInstance) {
        const tempglyph = s.getTransformedGlyph(true);
        if (tempglyph) {
          newshapes.push(...tempglyph.shapes);
        }
      } else {
        newshapes.push(s);
      }
    }
  }

  cloned.shapes = newshapes;
  return cloned;
}

export function insertComponentInstance(
  sourceComponentID: string,
  destinationGlyphID?: string,
  copyGlyphAttributes?: { srcAutoWidth?: boolean; srcWidth?: boolean; srcLSB?: boolean; srcRSB?: boolean }
): boolean {
  if (!_GP || !_UI) return false;

  const select = !destinationGlyphID;
  destinationGlyphID = destinationGlyphID || _UI.selectedGlyphID || '';
  copyGlyphAttributes = copyGlyphAttributes || { srcAutoWidth: false, srcWidth: false, srcLSB: false, srcRSB: false };

  const destinationGlyph = getGlyphStatic(destinationGlyphID, true);
  if (!destinationGlyph) return false;

  if (destinationGlyph.canAddComponent(sourceComponentID)) {
    const name = 'Instance of ' + getGlyphNameStatic(sourceComponentID);
    const nci = new ComponentInstance({ link: sourceComponentID, name });
    const sourceComponentGlyph = getGlyphStatic(sourceComponentID);

    destinationGlyph.shapes.push(nci);
    destinationGlyph.changed();

    addToUsedIn(sourceComponentID, destinationGlyphID);

    if (sourceComponentGlyph) {
      if (copyGlyphAttributes.srcAutoWidth) destinationGlyph.isautowide = sourceComponentGlyph.isautowide;
      if (copyGlyphAttributes.srcWidth) destinationGlyph.glyphwidth = sourceComponentGlyph.glyphwidth;
      if (copyGlyphAttributes.srcLSB) destinationGlyph.leftsidebearing = sourceComponentGlyph.leftsidebearing;
      if (copyGlyphAttributes.srcRSB) destinationGlyph.rightsidebearing = sourceComponentGlyph.rightsidebearing;
    }

    return true;
  } else {
    console.warn("A circular link was found, components can't include links to themselves.");
    return false;
  }
}

export function addToUsedIn(sourceComponentGlyphID: string, glyphWhereItsUsedID: string): void {
  if (!_GP) return;
  const sourceComponentGlyph = getGlyphStatic(sourceComponentGlyphID);
  if (!sourceComponentGlyph) return;

  if (!sourceComponentGlyph.usedin) sourceComponentGlyph.usedin = [];
  sourceComponentGlyph.usedin.push('' + glyphWhereItsUsedID);
  sourceComponentGlyph.usedin.sort((a: string, b: string) => Number(a) - Number(b));
  sourceComponentGlyph.usedin = [...new Set(sourceComponentGlyph.usedin)];
}

export function removeFromUsedIn(sourceComponentGlyphID: string, glyphToRemoveID: string): void {
  if (!_GP) return;
  const sourceComponentGlyph = getGlyphStatic(sourceComponentGlyphID);
  if (!sourceComponentGlyph?.usedin) return;

  sourceComponentGlyph.usedin.sort((a: string, b: string) => Number(a) - Number(b));
  sourceComponentGlyph.usedin = [...new Set(sourceComponentGlyph.usedin)];
  sourceComponentGlyph.usedin = sourceComponentGlyph.usedin.filter((id: string) => id !== '' + glyphToRemoveID);
}

// ---------------------------------------------------------------------------
// Utility helpers
// ---------------------------------------------------------------------------
function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

function validateNiceAngle(angle: number): number {
  angle = angle % 360;
  if (angle < 0) angle += 360;
  return angle;
}

function getGlyphNameStatic(id: string): string {
  const g = getGlyphStatic(id);
  return g?.name || id;
}

function getFirstComponentID(): string {
  if (_GP?.components) {
    const keys = Object.keys(_GP.components);
    return keys[0] || '';
  }
  return '';
}

function isval(val: unknown): boolean {
  return val !== undefined && val !== null && val !== '';
}

function makeUIMins(): Maxes {
  return { xmin: 0, xmax: 0, ymin: 0, ymax: 0 };
}
