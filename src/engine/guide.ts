// ---------------------------------------------------------------------------
// Font Studio – Guide class
// ---------------------------------------------------------------------------

import type { GuideData } from './types';

// ---------------------------------------------------------------------------
// Forward-declared globals
// ---------------------------------------------------------------------------
let _GP: any;
let _UI: any;

export function setGuideGlobals(gp: any, ui: any) {
  _GP = gp;
  _UI = ui;
}

// ---------------------------------------------------------------------------
// Guide class
// ---------------------------------------------------------------------------
export class Guide {
  readonly objtype = 'guide' as const;
  type: 'vertical' | 'horizontal';
  name: string;
  location: number;
  color: string;
  visible: boolean;
  showname: boolean;
  editable: boolean;

  constructor(oa?: Partial<GuideData>) {
    oa = oa || {};
    this.type = oa.type || 'vertical';
    this.name = oa.name || this.type + ' guide';
    this.location = oa.location ?? 200;
    this.color = oa.color || makeRandomSaturatedColor();
    this.visible = oa.visible ?? true;
    this.showname = oa.showname ?? true;
    this.editable = oa.editable ?? true;
  }

  // -----------------------------------------------------------------------
  // Cloning
  // -----------------------------------------------------------------------
  clone(): Guide {
    return new Guide({
      type: this.type,
      name: this.name,
      location: this.location,
      color: this.color,
      visible: this.visible,
      showname: this.showname,
      editable: this.editable,
    });
  }

  // -----------------------------------------------------------------------
  // Drawing
  // -----------------------------------------------------------------------
  draw(delta?: number, ctx?: CanvasRenderingContext2D, cansize?: number): void {
    if (!this.visible) return;

    ctx = ctx || _UI?.glypheditctx;
    cansize = cansize || _UI?.glypheditcanvassize || 2000;
    if (!ctx) return;

    const psc = _GP?.projectsettings?.colors || {};
    const v = _UI?.getView?.('guide') || { dx: 0, dy: 0, dz: 1 };
    const start = { x: 0, y: 0 };
    const end = { x: 0, y: 0 };
    const label = { x: 0, y: 0 };
    const pad = 5;
    let pos: number;

    if (this.type === 'horizontal') {
      pos = Math.round(v.dy - this.location * v.dz);
      if (delta) pos += delta * v.dz;
      start.x = 0;
      start.y = pos;
      end.x = cansize;
      end.y = pos;
      label.x = 25;
      label.y = pos - pad;
    } else {
      pos = Math.round(v.dx - this.location * v.dz * -1);
      if (delta) pos += delta * v.dz;
      start.x = pos;
      start.y = 0;
      end.x = pos;
      end.y = cansize;
      label.x = pos + pad;
      label.y = 11;
    }

    const alpha = transparencyToAlpha(
      this.editable
        ? (psc.customguidetransparency ?? 50)
        : (psc.systemguidetransparency ?? 75)
    );
    const color = applyAlpha(this.color, alpha);

    if (color !== 'rgba(255,255,255,1)') {
      // Draw line
      ctx.strokeStyle = color;
      ctx.globalAlpha = 1;
      ctx.lineWidth = 1;
      if (delta) ctx.strokeStyle = shiftColor(color, 0.6);
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();
      ctx.closePath();

      // Draw label
      if (this.showname && _UI?.showguidelabels && !delta) {
        ctx.fillStyle = color;
        ctx.font = '10px tahoma, verdana, sans-serif';
        ctx.fillText(this.name, label.x, label.y);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Static helpers
// ---------------------------------------------------------------------------
function makeRandomSaturatedColor(): string {
  const sat = Math.floor(Math.random() * 5) * 51;
  const arr = [0, 0, 0];
  const satloc = Math.floor(Math.random() * 3);
  arr[satloc] = sat;
  switch (satloc) {
    case 0:
      arr[1] = 0;
      arr[2] = 255;
      break;
    case 1:
      arr[0] = 0;
      arr[2] = 255;
      break;
    case 2:
      arr[0] = 255;
      arr[1] = 0;
      break;
  }
  return `rgb(${arr[0]},${arr[1]},${arr[2]})`;
}

function transparencyToAlpha(transparency: number): number {
  return transparency / 100;
}

function applyAlpha(color: string, alpha: number): string {
  const match = color.match(/rgb\((\d+),(\d+),(\d+)\)/);
  if (match) {
    return `rgba(${match[1]},${match[2]},${match[3]},${alpha})`;
  }
  return color;
}

function shiftColor(color: string, factor: number): string {
  const match = color.match(/rgba?\((\d+),(\d+),(\d+)/);
  if (match) {
    const r = Math.min(255, Math.round(Number(match[1]) * factor));
    const g = Math.min(255, Math.round(Number(match[2]) * factor));
    const b = Math.min(255, Math.round(Number(match[3]) * factor));
    return `rgba(${r},${g},${b},1)`;
  }
  return color;
}
