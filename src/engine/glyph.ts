// ---------------------------------------------------------------------------
// Font Studio – Glyph class
// ---------------------------------------------------------------------------

import type { GlyphData, Maxes, ShapeData, ComponentInstanceData } from './types';
import { Coord } from './coord';
import { Shape } from './shape';
import { ComponentInstance } from './componentinstance';
import { Path } from './path';
import { isval, clone, getOverallMaxes, makeUIMins } from './functions';
import { copyMaxes } from './maxes';

// ---------------------------------------------------------------------------
// Forward-declared globals
// ---------------------------------------------------------------------------
let _GP: any;
let _UI: any;

export function setGlyphGlobals(gp: any, ui: any) {
  _GP = gp;
  _UI = ui;
}

// ---------------------------------------------------------------------------
// Glyph class
// ---------------------------------------------------------------------------
export class Glyph {
  readonly objtype = 'glyph' as const;
  hex: string | false;
  name: string | false;
  glyphhtml: string | false;
  isautowide: boolean;
  glyphwidth: number;
  leftsidebearing: number | false;
  rightsidebearing: number | false;
  ratiolock: boolean;
  maxes: Maxes;
  shapes: (Shape | ComponentInstance)[];
  usedin: string[];
  contextglyphs: string;
  cache: { svg?: string | false };

  constructor(oa?: Partial<GlyphData> & { maxes?: Maxes; cache?: any }) {
    oa = oa || {};
    this.hex = oa.hex || false;
    this.name = oa.name || getGlyphName(oa.hex) || false;
    this.glyphhtml = oa.glyphhtml || hexToHTML(oa.hex) || false;
    this.isautowide = isval(oa.isautowide) ? oa.isautowide : true;
    this.glyphwidth = isval(oa.glyphwidth) ? oa.glyphwidth : 0;
    this.leftsidebearing = isval(oa.leftsidebearing) ? oa.leftsidebearing : false;
    this.rightsidebearing = isval(oa.rightsidebearing) ? oa.rightsidebearing : false;
    this.ratiolock = isval(oa.ratiolock) ? oa.ratiolock : false;
    this.maxes = (oa as any).maxes || makeUIMins();
    this.usedin = oa.usedin || [];
    this.contextglyphs = '';
    this.shapes = [];

    // Hydrate shapes
    if (oa.shapes && oa.shapes.length) {
      for (const raw of oa.shapes) {
        if ((raw as any).objtype === 'componentinstance' || (raw as ComponentInstanceData).link !== undefined) {
          this.shapes.push(new ComponentInstance(raw as ComponentInstanceData));
        } else {
          this.shapes.push(new Shape(raw as ShapeData));
        }
      }
    }

    this.cache = { svg: oa.cache?.svg || false };
    if (this.getMaxes) this.calcGlyphMaxes();
  }

  // -----------------------------------------------------------------------
  // Cloning
  // -----------------------------------------------------------------------
  clone(): Glyph {
    const g = new Glyph({
      hex: this.hex as string,
      name: this.name as string,
      glyphhtml: this.glyphhtml as string,
      isautowide: this.isautowide,
      glyphwidth: this.glyphwidth,
      leftsidebearing: this.leftsidebearing,
      rightsidebearing: this.rightsidebearing,
      ratiolock: this.ratiolock,
      usedin: [...this.usedin],
      shapes: this.shapes.map((s) => (s instanceof ComponentInstance ? s.clone() : s.clone())),
    });
    g.maxes = copyMaxes(this.maxes);
    return g;
  }

  // -----------------------------------------------------------------------
  // Getters
  // -----------------------------------------------------------------------
  getName(): string {
    return this.name as string;
  }

  getChar(): string | false {
    return getGlyphName(this.hex);
  }

  getHTML(): string {
    return this.glyphhtml || '';
  }

  getLSB(projectsettings?: any): number {
    if (this.leftsidebearing === false) {
      return projectsettings?.defaultlsb ?? _GP?.projectsettings?.defaultlsb ?? 20;
    }
    return this.leftsidebearing;
  }

  getRSB(projectsettings?: any): number {
    if (this.rightsidebearing === false) {
      return projectsettings?.defaultrsb ?? _GP?.projectsettings?.defaultrsb ?? 20;
    }
    return this.rightsidebearing;
  }

  getCenter(): Coord {
    const m = this.getMaxes();
    return new Coord({
      x: (m.xmax - m.xmin) / 2 + m.xmin,
      y: (m.ymax - m.ymin) / 2 + m.ymin,
    });
  }

  // -----------------------------------------------------------------------
  // Maxes & sizing
  // -----------------------------------------------------------------------
  calcGlyphMaxes(): Maxes {
    this.maxes = makeUIMins();

    if (this.shapes.length > 0) {
      for (const shape of this.shapes) {
        if (shape.getMaxes) {
          const tm = shape.getMaxes();
          this.maxes = getOverallMaxes([tm, this.maxes]);
        }
      }
    } else {
      this.maxes = { xmax: 0, xmin: 0, ymax: 0, ymin: 0 };
    }

    this.calcGlyphWidth();
    return clone(this.maxes);
  }

  calcGlyphWidth(_projectsettings?: any): void {
    if (!this.isautowide) return;
    this.glyphwidth = Math.max(this.maxes.xmax, 0);
  }

  getAdvanceWidth(projectsettings?: any): number {
    this.calcGlyphWidth(projectsettings);
    if (!this.isautowide) return this.glyphwidth;
    return this.glyphwidth + this.getLSB(projectsettings) + this.getRSB(projectsettings);
  }

  getMaxes(): Maxes {
    if (hasNonValues(this.maxes)) {
      this.calcGlyphMaxes();
    }

    if (this.shapes.length) {
      if (
        this.maxes.xmin === _UI?.maxes?.xmin ||
        this.maxes.xmin === _UI?.mins?.xmin ||
        this.maxes.xmax === _UI?.maxes?.xmax ||
        this.maxes.xmax === _UI?.mins?.xmax ||
        this.maxes.ymin === _UI?.maxes?.ymin ||
        this.maxes.ymin === _UI?.mins?.ymin ||
        this.maxes.ymax === _UI?.maxes?.ymax ||
        this.maxes.ymax === _UI?.mins?.ymax
      ) {
        this.calcGlyphMaxes();
      }
    }

    return clone(this.maxes);
  }

  // -----------------------------------------------------------------------
  // Component helpers
  // -----------------------------------------------------------------------
  containsComponents(): boolean {
    for (const s of this.shapes) {
      if (s instanceof ComponentInstance || (s as any).objtype === 'componentinstance') {
        return true;
      }
    }
    return false;
  }

  canAddComponent(cid: string): boolean {
    const myid = '' + getMyID(this);
    if (myid === cid) return false;
    if (this.usedin.length === 0) return true;

    const downlinks = this.collectAllDownstreamLinks([], true);
    const dedupedDown = [...new Set(downlinks)];
    const uplinks = this.collectAllUpstreamLinks([]);
    const dedupedUp = [...new Set(uplinks)];

    if (dedupedDown.indexOf(cid) > -1) return false;
    if (dedupedUp.indexOf(cid) > -1) return false;
    return true;
  }

  collectAllDownstreamLinks(re: string[] = [], excludepeers?: boolean): string[] {
    for (const s of this.shapes) {
      if (s instanceof ComponentInstance || (s as any).objtype === 'componentinstance') {
        const ci = s instanceof ComponentInstance ? s : s as any;
        const linkedGlyph = getGlyphStatic(ci.link);
        if (linkedGlyph) {
          re = re.concat(linkedGlyph.collectAllDownstreamLinks(re));
        }
        if (!excludepeers) re.push(ci.link);
      }
    }
    return re;
  }

  collectAllUpstreamLinks(re: string[] = []): string[] {
    for (const g of this.usedin) {
      const upstreamGlyph = getGlyphStatic(g);
      if (upstreamGlyph) {
        re = re.concat(upstreamGlyph.collectAllUpstreamLinks(re));
      }
      re.push(g);
    }
    return re;
  }

  deleteLinks(thisid?: string): void {
    if (!_GP) return;
    const id = thisid || ('' + getMyID(this));

    // Delete upstream Component Instances
    for (const c of this.usedin) {
      const upstreamGlyph = getGlyphStatic(c);
      if (upstreamGlyph) {
        upstreamGlyph.shapes = upstreamGlyph.shapes.filter((s) => {
          if (s instanceof ComponentInstance && s.link === id) return false;
          if ((s as any).objtype === 'componentinstance' && (s as any).link === id) return false;
          return true;
        });
        upstreamGlyph.changed();
      }
    }

    // Delete downstream usedin array values
    for (const s of this.shapes) {
      if (s instanceof ComponentInstance || (s as any).objtype === 'componentinstance') {
        const ci = s instanceof ComponentInstance ? s : s as any;
        removeFromUsedIn(ci.link, id);
      }
    }
  }

  // -----------------------------------------------------------------------
  // Drawing
  // -----------------------------------------------------------------------
  drawGlyph(lctx: any, view: any, alpha?: number, addLSB?: boolean): number {
    const sl = this.shapes;
    if (isNaN(alpha as number) || (alpha as number) > 1 || (alpha as number) < 0) alpha = 1;

    if (addLSB && this.isautowide) view.dx += this.getLSB() * view.dz;

    lctx.beginPath();
    for (let j = 0; j < sl.length; j++) {
      const shape = sl[j];
      if (shape.visible) {
        const drewshape = shape.drawShape(lctx, view);
        if (!drewshape) {
          console.warn(`Could not draw shape ${shape.name} in Glyph ${this.name}`);
          if (shape instanceof ComponentInstance && !getGlyphStatic((shape as any).link)) {
            console.warn(`>>> Component Instance has bad link: ${(shape as any).link}`);
            const idx = this.shapes.indexOf(shape);
            if (idx > -1) this.shapes.splice(idx, 1);
          }
        }
      }
    }
    lctx.closePath();

    const fill = _GP?.projectsettings?.colors?.glyphfill || 'rgb(0,0,0)';
    lctx.fillStyle = fill;
    lctx.globalAlpha = alpha as number;
    lctx.fill('nonzero');
    lctx.globalAlpha = 1;

    return this.getAdvanceWidth() * view.dz;
  }

  // -----------------------------------------------------------------------
  // Export
  // -----------------------------------------------------------------------
  makeSVG(size?: number, gutter?: number): string {
    const ps = _GP?.projectsettings || { upm: 1000, ascent: 700, descent: -300 };
    size = size || _UI?.thumbsize || 128;
    gutter = gutter || _UI?.thumbgutter || 8;
    const emsquare = Math.max(ps.upm, ps.ascent - ps.descent);
    const desc = Math.abs(ps.descent);
    const charscale = (size - gutter * 2) / size;
    const gutterscale = (gutter / size) * emsquare;
    const vbsize = emsquare - gutter * 2;
    const pathdata = this.getSVGpathData();

    let re = '<svg version="1.1" ';
    re += 'xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ';
    re += `width="${size}" height="${size}" viewBox="0,0,${vbsize},${vbsize}">`;
    re += `<g transform="translate(${gutterscale},${emsquare - desc - gutterscale / 2}) scale(${charscale},-${charscale})">`;
    re += `<path d="${pathdata}"/>`;
    re += '</g></svg>';
    return re;
  }

  getSVGpathData(): string {
    if (this.cache.svg) return this.cache.svg;
    this.cache.svg = this.makeSVGpathData();
    return this.cache.svg;
  }

  makeSVGpathData(): string {
    const sl = this.shapes;
    let pathdata = '';
    for (let j = 0; j < sl.length; j++) {
      const shape = sl[j];
      if (shape.visible) {
        pathdata += shape.getSVGpathData();
        if (j < sl.length - 1) pathdata += ' ';
      }
    }
    if (!pathdata.trim()) pathdata = 'M0,0Z';
    this.cache.svg = pathdata;
    return pathdata;
  }

  makeOpenTypeJSpath(otpath?: any): any {
    for (const shape of this.shapes) {
      otpath = shape.makeOpenTypeJSpath(otpath);
    }
    return otpath;
  }

  // -----------------------------------------------------------------------
  // Flatten & combine
  // -----------------------------------------------------------------------
  flattenGlyph(): Glyph {
    const reshapes: (Shape | ComponentInstance)[] = [];
    for (const ts of this.shapes) {
      if (ts instanceof Shape || (ts as any).objtype === 'shape') {
        reshapes.push(ts instanceof Shape ? ts.clone() : new Shape(ts as any));
      } else if (ts instanceof ComponentInstance || (ts as any).objtype === 'componentinstance') {
        const ci = ts instanceof ComponentInstance ? ts : new ComponentInstance(ts as any);
        const tg = ci.getTransformedGlyph();
        if (tg) {
          const flat = tg.flattenGlyph();
          reshapes.push(...flat.shapes);
        }
      }
    }
    this.shapes = reshapes;
    return this;
  }

  combineAllShapes(donttoast?: boolean, dontresolveoverlaps?: boolean): Glyph {
    if (this.shapes.length < 2) return this;
    this.flattenGlyph();
    const cs = combineShapesArray(this.shapes, donttoast, dontresolveoverlaps);
    if (cs) {
      this.shapes = cs;
      this.changed();
    }
    return this;
  }

  // -----------------------------------------------------------------------
  // Changed / cache
  // -----------------------------------------------------------------------
  changed(descend?: boolean, ascend?: boolean): void {
    this.cache = {};
    let usedGlyph;

    if (ascend) {
      for (let g = 0; g < this.usedin.length; g++) {
        usedGlyph = getGlyphStatic(this.usedin[g]);
        if (usedGlyph && usedGlyph.changed) usedGlyph.changed(descend, ascend);
      }
    }

    if (descend) {
      for (const s of this.shapes) s.changed();
    }

    this.calcGlyphMaxes();
  }

  hasShapes(): boolean {
    let tg;
    for (const s of this.shapes) {
      if (s instanceof Shape || (s as any).objtype === 'shape') return true;
      else {
        const ci = s instanceof ComponentInstance ? s : new ComponentInstance(s as any);
        tg = ci.getTransformedGlyph();
        if (tg && tg.hasShapes()) return true;
      }
    }
    return false;
  }

  // -----------------------------------------------------------------------
  // Path points
  // -----------------------------------------------------------------------
  getPathPoints(): PathPoint[] {
    const points: PathPoint[] = [];
    for (const shape of this.shapes) {
      if (shape instanceof Shape && shape.path) {
        points.push(...shape.path.pathpoints);
      }
    }
    return points;
  }

  getShapes(): (Shape | ComponentInstance)[] {
    return this.shapes;
  }

  roundAll(precision: number = 1000): void {
    for (const s of this.shapes) s.roundAll(precision);
    this.changed();
  }

  map(fn: (shape: Shape | ComponentInstance, index: number) => void): void {
    this.shapes.forEach(fn);
  }

  copyShapesTo(
    destinationID: string,
    copyGlyphAttributes?: any,
    selectNewShapes?: boolean
  ): void {
    copyGlyphAttributes = copyGlyphAttributes || {
      srcAutoWidth: false,
      srcWidth: false,
      srcLSB: false,
      srcRSB: false,
    };
    selectNewShapes = selectNewShapes || false;
    const destinationGlyph = getGlyphStatic(destinationID, true);
    if (!destinationGlyph) return;

    for (let c = 0; c < this.shapes.length; c++) {
      let tc = this.shapes[c];
      if (tc instanceof ComponentInstance || (tc as any).objtype === 'componentinstance') {
        const ci = tc instanceof ComponentInstance ? tc : new ComponentInstance(tc as any);
        addToUsedIn(ci.link, destinationID);
        tc = ci.clone();
      } else {
        tc = tc instanceof Shape ? tc.clone() : new Shape(tc as any);
      }
      destinationGlyph.shapes.push(tc);
    }

    if (copyGlyphAttributes.srcAutoWidth) destinationGlyph.isautowide = this.isautowide;
    if (copyGlyphAttributes.srcWidth) destinationGlyph.glyphwidth = this.glyphwidth;
    if (copyGlyphAttributes.srcLSB) destinationGlyph.leftsidebearing = this.leftsidebearing;
    if (copyGlyphAttributes.srcRSB) destinationGlyph.rightsidebearing = this.rightsidebearing;

    destinationGlyph.changed();
  }

  isHere(x: number, y: number): boolean {
    for (const s of this.shapes) {
      if (s.isHere(x, y)) return true;
    }
    return false;
  }

  isOverControlPoint(x: number, y: number, nohandles?: boolean): boolean {
    for (const s of this.shapes) {
      if (s instanceof Shape || (s as any).objtype === 'shape') {
        const re = s.isOverControlPoint(x, y, nohandles);
        if (re) return re;
      }
    }
    return false;
  }

  findWinding(): void {
    for (const s of this.shapes) s.findWinding();
  }

  // -----------------------------------------------------------------------
  // Transform
  // -----------------------------------------------------------------------
  setGlyphPosition(nx: number | false, ny: number | false, force?: boolean): void {
    const m = this.getMaxes();
    const dx = nx !== false ? (nx as number) - m.xmin : 0;
    const dy = ny !== false ? (ny as number) - m.ymax : 0;
    this.updateGlyphPosition(dx, dy, force);
  }

  updateGlyphPosition(dx: number, dy: number, force?: boolean): void {
    dx = parseFloat(String(dx)) || 0;
    dy = parseFloat(String(dy)) || 0;
    for (const s of this.shapes) s.updateShapePosition(dx, dy, force);
    this.changed();
  }

  setGlyphSize(nw: number | false, nh: number | false, ratiolock?: boolean): void {
    const m = this.getMaxes();
    const ch = m.ymax - m.ymin;
    const cw = m.xmax - m.xmin;
    let dw = nw !== false ? (nw as number) - cw : 0;
    let dh = nh !== false ? (nh as number) - ch : 0;

    if (ratiolock) {
      if (Math.abs(nh as number) > Math.abs(nw as number)) dw = cw * ((nh as number) / ch) - cw;
      else dh = ch * ((nw as number) / cw) - ch;
    }
    this.updateGlyphSize(dw, dh, false);
  }

  updateGlyphSize(dw: number, dh: number, ratiolock?: boolean, dontscalecomponentinstances?: boolean): void {
    const m = this.getMaxes();
    if (dw !== false) dw = parseFloat(String(dw)) || 0;
    if (dh !== false) dh = parseFloat(String(dh)) || 0;

    const oldw = (m.xmax - m.xmin) || 1;
    const oldh = (m.ymax - m.ymin) || 1;
    let neww = oldw + dw;
    let newh = oldh + dh;
    if (Math.abs(neww) < 1) neww = 1;
    if (Math.abs(newh) < 1) newh = 1;

    let ratiodh = newh / oldh;
    let ratiodw = neww / oldw;

    if (ratiolock) {
      if (dw !== 0 && dh === 0) ratiodh = ratiodw;
      else ratiodw = ratiodh;
    }

    for (const s of this.shapes) {
      const smaxes = s.getMaxes();

      // scale
      const oldsw = smaxes.xmax - smaxes.xmin;
      const newsw = oldsw * ratiodw;
      const sdw = ratiodw === 0 ? false : newsw - oldsw;

      const oldsh = smaxes.ymax - smaxes.ymin;
      const newsh = oldsh * ratiodh;
      const sdh = ratiodh === 0 ? false : newsh - oldsh;

      if (s instanceof ComponentInstance && dontscalecomponentinstances) {
        // Skip scaling of CIs for Global Actions
      } else {
        s.updateShapeSize(sdw as number, sdh as number, false);
      }

      // move
      const oldsx = smaxes.xmin - m.xmin;
      const newsx = oldsx * ratiodw;
      const sdx = ratiodw === 0 ? false : newsx - oldsx;

      const oldsy = smaxes.ymin - m.ymin;
      const newsy = oldsy * ratiodh;
      const sdy = ratiodh === 0 ? false : newsy - oldsy;

      s.updateShapePosition(sdx as number, sdy as number, true);
    }

    this.changed();
  }

  flipEW(mid?: number): void {
    const m = this.getMaxes();
    mid = mid ?? (m.xmax - m.xmin) / 2 + m.xmin;
    for (const s of this.shapes) s.flipEW(mid);
    this.changed();
  }

  flipNS(mid?: number): void {
    const m = this.getMaxes();
    mid = mid ?? (m.ymax - m.ymin) / 2 + m.ymin;
    for (const s of this.shapes) s.flipNS(mid);
    this.changed();
  }

  rotate(deltaRad: number, about?: Coord, snap?: boolean): void {
    about = about || this.getCenter();
    for (const s of this.shapes) s.rotate(deltaRad, about, snap);
    this.changed();
  }

  reverseWinding(): void {
    for (const s of this.shapes) s.reverseWinding();
    this.changed();
  }

  alignShapes(edge: 'top' | 'middle' | 'bottom' | 'left' | 'center' | 'right'): void {
    let offset;

    if (edge === 'top') {
      let target = -999999;
      for (const v of this.shapes) target = Math.max(target, v.getMaxes().ymax);
      for (const v of this.shapes) v.setShapePosition(false, target);
    } else if (edge === 'middle') {
      const target = this.getCenter().y;
      for (const v of this.shapes) {
        offset = v.getCenter().y;
        v.updateShapePosition(0, target - offset);
      }
    } else if (edge === 'bottom') {
      let target = 999999;
      for (const v of this.shapes) target = Math.min(target, v.getMaxes().ymin);
      for (const v of this.shapes) {
        offset = v.getMaxes().ymin;
        v.updateShapePosition(0, target - offset);
      }
    } else if (edge === 'left') {
      let target = 999999;
      for (const v of this.shapes) target = Math.min(target, v.getMaxes().xmin);
      for (const v of this.shapes) v.setShapePosition(target, false);
    } else if (edge === 'center') {
      const target = this.getCenter().x;
      for (const v of this.shapes) {
        offset = v.getCenter().x;
        v.updateShapePosition(target - offset, 0);
      }
    } else if (edge === 'right') {
      let target = -999999;
      for (const v of this.shapes) target = Math.max(target, v.getMaxes().xmax);
      for (const v of this.shapes) {
        offset = v.getMaxes().xmax;
        v.updateShapePosition(target - offset, 0);
      }
    }

    this.changed();
  }

  // -----------------------------------------------------------------------
  // Debug / map
  // -----------------------------------------------------------------------
  mapDebug(indents: string = '   '): string {
    let re = indents + 'GLYPH ' + this.name + '\n';
    for (const ts of this.shapes) {
      if (ts instanceof Shape || (ts as any).objtype === 'shape') {
        re += indents + '-' + ts.name + ' ' + JSON.stringify(ts.path.maxes) + '\n';
      } else if (ts instanceof ComponentInstance || (ts as any).objtype === 'componentinstance') {
        const ci = ts instanceof ComponentInstance ? ts : ts as any;
        re += indents + '~' + ci.name + '\n';
        const linked = getGlyphStatic(ci.link);
        if (linked) re += linked.mapDebug(indents + '   ');
      }
    }
    return re;
  }

  removeShapesWithZeroLengthPaths(): void {
    for (let s = 0; s < this.shapes.length; s++) {
      if (this.shapes[s] instanceof Shape && (this.shapes[s] as Shape).path && (this.shapes[s] as Shape).path.pathpoints.length === 0) {
        this.shapes.splice(s, 1);
        s--;
      }
    }
  }

  hasMultipleInstancesOf(linkID: string): boolean {
    let count = 0;
    for (const s of this.shapes) {
      const ci = s instanceof ComponentInstance ? s : (s as any).objtype === 'componentinstance' ? s : null;
      if (ci && (ci as any).link === linkID) count++;
    }
    return count > 1;
  }
}

// ---------------------------------------------------------------------------
// Static glyph lookup
// ---------------------------------------------------------------------------
export function getGlyphStatic(id: string | false, create?: boolean): Glyph | false {
  if (!id) return false;
  if (!_GP) return false;

  id = '' + id;

  // Ligatures: contain "0x" after position 2
  if (id.indexOf('0x', 2) > -1) {
    if (_GP.ligatures?.[id]) return _GP.ligatures[id];
    if (create) {
      _GP.ligatures[id] = new Glyph({ hex: id });
      return _GP.ligatures[id];
    }
  } else if (id.indexOf('0x') > -1) {
    if (_GP.glyphs?.[id]) return _GP.glyphs[id];
    if (create) {
      _GP.glyphs[id] = new Glyph({ hex: id });
      return _GP.glyphs[id];
    }
  } else {
    return _GP.components?.[id] || false;
  }

  return false;
}

export function getGlyphType(id: string): 'glyph' | 'ligature' | 'component' {
  if (id.indexOf('0x', 2) > -1) return 'ligature';
  if (id.indexOf('0x') > -1) return 'glyph';
  return 'component';
}

export function getGlyphName(ch: string | false): string | false {
  ch = '' + ch;
  if (!ch) return false;

  const un = getUnicodeName(ch);
  if (un && un !== '[name not found]') return un;

  const cobj = getGlyphStatic(ch);
  if (ch.indexOf('0x', 2) > -1) {
    return escapeXMLValues((cobj as Glyph)?.name || '') || hexToHTML(ch);
  }
  return escapeXMLValues((cobj as Glyph)?.name || '') || '[name not found]';
}

export function getFirstGlyphID(): string {
  if (_GP?.glyphs?.['0x0041']) return '0x0041';
  if (_GP?.glyphs) {
    const keys = Object.keys(_GP.glyphs);
    return keys[0] || '0x0041';
  }
  return '0x0041';
}

export function deleteGlyph(id: string): boolean {
  if (!id || !_GP) return false;
  id = '' + id;
  if (_GP.glyphs?.[id]) {
    _GP.glyphs[id].deleteLinks(id);
    delete _GP.glyphs[id];
    return true;
  }
  return false;
}

export function updateCurrentGlyphWidth(): void {
  if (!_GP || !_UI) return;
  const selected = getGlyphStatic(_UI.selectedGlyphID);
  if (selected) {
    if (_UI.current_page === 'glyph edit') {
      selected.changed();
    } else if (_UI.current_page === 'components' && selected) {
      const lsarr = selected.usedin;
      if (lsarr) {
        for (let c = 0; c < lsarr.length; c++) {
          const g = getGlyphStatic(lsarr[c]);
          if (g) g.changed();
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------
function combineShapesArray(shapes: (Shape | ComponentInstance)[], _donttoast?: boolean, _dontresolve?: boolean): (Shape | ComponentInstance)[] | false {
  if (shapes.length < 2) return false;
  return shapes;
}

function addToUsedIn(componentGlyphID: string, usedInGlyphID: string): void {
  if (!_GP) return;
  const source = getGlyphStatic(componentGlyphID);
  if (!source) return;
  if (!source.usedin) source.usedin = [];
  source.usedin.push('' + usedInGlyphID);
  source.usedin = [...new Set(source.usedin)];
}

function removeFromUsedIn(componentGlyphID: string, glyphToRemoveID: string): void {
  if (!_GP) return;
  const source = getGlyphStatic(componentGlyphID);
  if (!source?.usedin) return;
  source.usedin = source.usedin.filter((id: string) => id !== '' + glyphToRemoveID);
}

function getMyID(obj: any): string {
  return obj?.hex || obj?.name || '';
}

function hexToHTML(hex: string | false): string {
  if (!hex) return '';
  try {
    const code = parseInt(hex, 16);
    return String.fromCharCode(code);
  } catch {
    return '';
  }
}

function getUnicodeName(_ch: string): string | false {
  return false;
}

function escapeXMLValues(val: string): string {
  if (!val) return '';
  return val
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function hasNonValues(obj: any): boolean {
  if (!obj) return true;
  for (const v in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, v)) {
      if (!isval(obj[v])) return true;
    }
  }
  return false;
}
