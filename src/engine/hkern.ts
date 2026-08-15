// ---------------------------------------------------------------------------
// Font Studio – HKern class
// ---------------------------------------------------------------------------

import type { HKernData } from './types';

// ---------------------------------------------------------------------------
// Forward-declared globals
// ---------------------------------------------------------------------------
let _GP: any;
let _UI: any;

export function setHKernGlobals(gp: any, ui: any) {
  _GP = gp;
  _UI = ui;
}

// ---------------------------------------------------------------------------
// HKern class
// ---------------------------------------------------------------------------
export class HKern {
  readonly objtype = 'hkern' as const;
  leftgroup: string[];
  rightgroup: string[];
  value: number;

  constructor(oa?: Partial<HKernData>) {
    oa = oa || {};
    this.leftgroup = oa.leftgroup || [];
    this.rightgroup = oa.rightgroup || [];
    this.value = oa.value || 0;
  }

  // -----------------------------------------------------------------------
  // Cloning
  // -----------------------------------------------------------------------
  clone(): HKern {
    return new HKern({
      leftgroup: [...this.leftgroup],
      rightgroup: [...this.rightgroup],
      value: this.value,
    });
  }

  // -----------------------------------------------------------------------
  // Getters
  // -----------------------------------------------------------------------
  getName(): string {
    const left = hexToChars(this.leftgroup.join(''));
    const right = hexToChars(this.rightgroup.join(''));
    return `${left} | ${right}`;
  }

  getDisplayMetrics(): { width: number; center: number } {
    let leftmax = 0;
    let rightmax = 0;

    // Maxes from right-hand group
    for (const id of this.rightgroup) {
      const ch = getGlyphStatic(id, true);
      if (ch) rightmax = Math.max(rightmax, ch.getAdvanceWidth());
    }

    // Maxes from left-hand group
    for (const id of this.leftgroup) {
      const ch = getGlyphStatic(id, true);
      if (ch) leftmax = Math.max(leftmax, ch.getAdvanceWidth());
    }

    return {
      width: leftmax + rightmax - this.value,
      center: leftmax,
    };
  }
}

// ---------------------------------------------------------------------------
// Static helpers
// ---------------------------------------------------------------------------
function hexToChars(hex: string): string {
  try {
    // Split hex string into individual code points
    const chars: string[] = [];
    const cleaned = hex.replace(/0x/gi, '');
    for (let i = 0; i < cleaned.length; i += 4) {
      const cp = parseInt(cleaned.substring(i, i + 4), 16);
      if (!isNaN(cp)) chars.push(String.fromCharCode(cp));
    }
    return chars.join('');
  } catch {
    return hex;
  }
}

function getGlyphStatic(id: string, _create?: boolean): any {
  if (!_GP) return false;
  const all = { ..._GP.glyphs, ..._GP.components, ..._GP.ligatures };
  return all[id] || false;
}
