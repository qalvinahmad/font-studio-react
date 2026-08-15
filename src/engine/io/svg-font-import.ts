// ---------------------------------------------------------------------------
// Font Studio – SVG Font format importer
// ---------------------------------------------------------------------------

import type { GlyphrProjectData, GlyphData, ShapeData, PathData, PathPointData, CoordData, HKernData } from '../types';
import { xmlToJson } from '../lib/xml-to-json';

/**
 * Import an SVG Font file and return a complete GlyphrProjectData object.
 *
 * Parses the SVG `<font>`, `<font-face>`, `<glyph>`, and `<hkern>` elements.
 *
 * @param svgFontString - raw SVG Font XML string
 */
export function importSVGFont(svgFontString: string): GlyphrProjectData {
  const json = xmlToJson(svgFontString);

  const font = json?.svg?.font;
  if (!font) {
    throw new Error('No <font> element found in SVG Font input.');
  }

  const fontFace = font['font-face'] || font['font-face-$'];
  const metrics = extractFontMetrics(fontFace);
  const horizMetrics = extractHorizontalMetrics(font['horizontal-xmlns']);

  const projectsettings = buildProjectSettings(font, metrics, horizMetrics);
  const metadata = buildMetadata(fontFace);
  const glyphs = extractGlyphs(font.glyph || []);
  const kerning = extractKerning(font.hkern || []);

  return {
    projectsettings,
    metadata,
    glyphs,
    ligatures: {},
    kerning,
    components: {},
  };
}

// ---------------------------------------------------------------------------
// Font metrics extraction
// ---------------------------------------------------------------------------

interface FontMetrics {
  unitsPerEm: number;
  ascent: number;
  descent: number;
  capHeight: number;
  xHeight: number;
}

function extractFontMetrics(face: any): FontMetrics {
  if (!face || typeof face !== 'object') {
    return { unitsPerEm: 1000, ascent: 800, descent: -200, capHeight: 700, xHeight: 500 };
  }

  const attrs = face['$'] || face;
  const upm = num(attrs['units-per-em'] || attrs['unitsPerEm'], 1000);
  const ascent = num(attrs.ascent, upm * 0.8);
  const descent = num(attrs.descent, -upm * 0.2);
  const capHeight = num(attrs['cap-height'] || attrs.capHeight, upm * 0.7);
  const xHeight = num(attrs['x-height'] || attrs.xHeight, upm * 0.5);

  return { unitsPerEm: upm, ascent, descent, capHeight, xHeight };
}

function extractHorizontalMetrics(hmtx: any): { horizAdvX: number } {
  if (!hmtx || typeof hmtx !== 'object') return { horizAdvX: 600 };
  const attrs = hmtx['$'] || hmtx;
  return { horizAdvX: num(attrs['horiz-adv-x'] || attrs.horizAdvX, 600) };
}

// ---------------------------------------------------------------------------
// Project settings & metadata
// ---------------------------------------------------------------------------

function buildProjectSettings(
  font: any,
  metrics: FontMetrics,
  horizMetrics: { horizAdvX: number },
) {
  return {
    name: font['$']?.['id'] || 'Imported SVG Font',
    namehtml: '',
    upm: metrics.unitsPerEm,
    ascender: metrics.ascent,
    capheight: metrics.capHeight,
    xheight: metrics.xHeight,
    descender: metrics.descent,
    overshoot: 10,
    linegap: 0,
    vlinegap: 0,
    alttextaxis: false,
    guidelines: [],
    guidepersistence: {},
    defaultlsb: 0,
    defaultrsb: 0,
    compsmart: true,
    logocase: false,
    logomove: false,
    printmetrics: false,
    printmetricsy: 0,
    stemweight: 0,
    selectsort: 'alpha' as const,
    direction: 'ltr' as const,
    colorTXBG: 'rgb(255,255,255)',
    colorFILL: 'rgb(0,0,0)',
    colorSTROKE: 'rgb(0,0,0)',
    colorTXFG: 'rgb(0,0,0)',
    colorBTNS: 'rgb(0,170,225)',
    colorBTNH: 'rgb(0,200,255)',
    colorBTNA: 'rgb(0,100,150)',
    colorSel1: 'rgb(0,170,225)',
    colorSel2: 'rgb(255,140,0)',
    colorGly1: 'rgb(200,200,200)',
    colorGly2: 'rgb(150,150,150)',
    colorGly3: 'rgb(100,100,100)',
    colorGly4: 'rgb(200,200,200)',
    colorGly5: 'rgb(150,150,150)',
    colorGly6: 'rgb(100,100,100)',
    colorGly7: 'rgb(200,200,200)',
    colorGly8: 'rgb(150,150,150)',
    colorIGLY: 'rgb(255,255,255)',
    colors: [],
    session: {
      history: [],
      historyPointer: 0,
      currentGlyph: '0x0041',
      tool: 'shaperesize' as const,
      view: { dx: 0, dy: 0, dz: 1 },
      selectesShape: 0,
      selectedPoints: [],
      selectedShape: 0,
      guide: { edit: false, selectedGuide: 0, selectedGuideKp: '' },
      popup: '',
    },
    version: '2.0',
    versionnum: 200,
    initialversionnum: 200,
    projectid: '',
    italicangle: 0,
    griddivisions: 10,
    glyphrange: {
      basiclatin: true,
      latinsupplement: false,
      latinextendeda: false,
      latinextendedb: false,
      custom: [] as { begin: number; end: number }[],
      filternoncharpoints: true,
    },
    pointsize: 7,
    spinnervaluechange: 1,
    renderpointssnappedtogrid: true,
    roundotfvalues: true,
    combleshapesonexport: false,
    maxcombleshapesonexport: 30,
    svgprecision: 3,
    showkeyboardtipsicon: true,
    stoppagenavigation: true,
    formatsavefile: true,
    showoutline: false,
    showfill: true,
    guides: {},
    snaptogrid: false,
    snaptoguides: false,
    snapdistance: 10,
    showcontextglyphguides: true,
    markglyphchooserglyphs: false,
    marknonintegerpoints: false,
    markoverlappingpointsdistance: -1,
  } as any;
}

function buildMetadata(face: any) {
  const attrs = face?.['$'] || face || {};
  return {
    designer: attrs['Designer'] || '',
    designerurl: attrs['Designer-url'] || '',
    foundry: attrs['Foundry'] || '',
    foundryurl: attrs['Foundry-url'] || '',
    license: attrs['License'] || '',
    licenseurl: attrs['License-url'] || '',
    version: attrs['Version'] || '',
    description: attrs['Description'] || '',
    copyright: attrs['Copyright'] || attrs['copyright'] || '',
    trademark: '',
    category: attrs['Categories'] || '',
    subcategory: '',
    created: '',
    modified: '',
  };
}

// ---------------------------------------------------------------------------
// Glyph extraction
// ---------------------------------------------------------------------------

function extractGlyphs(rawGlyphs: any[]): Record<string, GlyphData> {
  const result: Record<string, GlyphData> = {};

  const glyphArray = Array.isArray(rawGlyphs) ? rawGlyphs : [rawGlyphs];

  for (const g of glyphArray) {
    if (!g || typeof g !== 'object') continue;

    const attrs = g['$'] || g;
    const unicode = attrs['unicode'];
    if (!unicode) continue;

    const hex = unicodeToHex(unicode);
    const glyphName = attrs['glyph-name'] || attrs['glyphName'] || '';
    const horizAdvX = attrs['horiz-adv-x'] || attrs['horizAdvX'];

    const pathData = g['path'] || g['path-$'];
    let shapes: ShapeData[] = [];

    if (pathData) {
      const d = pathData['$']?.d || pathData.d || '';
      if (d) {
        shapes = parseSVGPathToShapes(d);
      }
    }

    const width = horizAdvX ? Number(horizAdvX) : undefined;

    result[hex] = {
      hex,
      name: glyphName,
      glyphhtml: hexToHTML(hex),
      isautowide: width === undefined,
      glyphwidth: width ?? 0,
      leftsidebearing: false,
      rightsidebearing: false,
      ratiolock: false,
      shapes,
      usedin: [],
      contextglyphs: '',
    };
  }

  return result;
}

// ---------------------------------------------------------------------------
// Kerning extraction
// ---------------------------------------------------------------------------

function extractKerning(rawHkerns: any[]): Record<string, HKernData> {
  const result: Record<string, HKernData> = {};
  const hkernArray = Array.isArray(rawHkerns) ? rawHkerns : [rawHkerns];

  let kernIndex = 0;

  for (const hk of hkernArray) {
    if (!hk || typeof hk !== 'object') continue;

    const attrs = hk['$'] || hk;
    const u1 = attrs['u1'] || '';
    const u2 = attrs['u2'] || '';
    const k = attrs['k'] || attrs['kern'] || '0';

    const leftGroup = parseUnicodeList(u1);
    const rightGroup = parseUnicodeList(u2);
    const value = Number(k) || 0;

    if (leftGroup.length && rightGroup.length) {
      result[`hkern_${kernIndex}`] = {
        leftgroup: leftGroup,
        rightgroup: rightGroup,
        value,
      };
      kernIndex++;
    }
  }

  return result;
}

function parseUnicodeList(unicodeAttr: string): string[] {
  if (!unicodeAttr) return [];
  return unicodeAttr
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      // Handle "U+0041" format
      if (s.startsWith('U+') || s.startsWith('u+')) {
        return '0x' + s.substring(2).toUpperCase().padStart(4, '0');
      }
      // Handle direct character
      if (s.length === 1) {
        return '0x' + s.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0');
      }
      return s;
    });
}

// ---------------------------------------------------------------------------
// SVG path parsing for glyph paths (simplified – uses M, L, C, Q, Z)
// ---------------------------------------------------------------------------

function parseSVGPathToShapes(d: string): ShapeData[] {
  const shapes: ShapeData[] = [];
  const commands = tokenizeSVGPath(d);
  const pathpoints: PathPointData[] = [];

  let cx = 0, cy = 0;
  let sx = 0, sy = 0;
  let lx = 0, ly = 0;
  let lastCPX = 0, lastCPY = 0;
  let lastCmd = '';

  function addPP(px: number, py: number, h1x: number, h1y: number, h2x: number, h2y: number, u1: boolean, u2: boolean) {
    pathpoints.push({
      P: { x: px, y: py, xlock: false, ylock: false },
      H1: { x: h1x, y: h1y, xlock: false, ylock: false },
      H2: { x: h2x, y: h2y, xlock: false, ylock: false },
      type: 'corner',
      useh1: u1,
      useh2: u2,
    });
  }

  for (const cmd of commands) {
    const rel = cmd.isRelative;
    const v = cmd.values;

    switch (cmd.command) {
      case 'M':
        if (pathpoints.length > 0) {
          shapes.push(makeShape(pathpoints.splice(0));
        }
        cx = rel ? cx + v[0] : v[0];
        cy = rel ? cy + v[1] : v[1];
        sx = cx; sy = cy;
        for (let i = 2; i < v.length; i += 2) {
          const nx = rel ? cx + v[i] : v[i];
          const ny = rel ? cy + v[i + 1] : v[i + 1];
          addPP(cx, cy, cx, cy, nx, ny, false, true);
          cx = nx; cy = ny;
        }
        break;

      case 'L':
        for (let i = 0; i < v.length; i += 2) {
          const nx = rel ? cx + v[i] : v[i];
          const ny = rel ? cy + v[i + 1] : v[i + 1];
          addPP(cx, cy, cx, cy, nx, ny, false, true);
          cx = nx; cy = ny;
        }
        break;

      case 'H':
        for (let i = 0; i < v.length; i++) {
          const nx = rel ? cx + v[i] : v[i];
          addPP(cx, cy, cx, cy, nx, cy, false, true);
          cx = nx;
        }
        break;

      case 'V':
        for (let i = 0; i < v.length; i++) {
          const ny = rel ? cy + v[i] : v[i];
          addPP(cx, cy, cx, cy, cx, ny, false, true);
          cy = ny;
        }
        break;

      case 'C':
        for (let i = 0; i < v.length; i += 6) {
          const cp1x = rel ? cx + v[i] : v[i];
          const cp1y = rel ? cy + v[i + 1] : v[i + 1];
          const cp2x = rel ? cx + v[i + 2] : v[i + 2];
          const cp2y = rel ? cy + v[i + 3] : v[i + 3];
          const ex = rel ? cx + v[i + 4] : v[i + 4];
          const ey = rel ? cy + v[i + 5] : v[i + 5];
          addPP(cx, cy, cp1x, cp1y, cp2x, cp2y, true, true);
          cx = ex; cy = ey;
          lastCPX = cp2x; lastCPY = cp2y;
        }
        break;

      case 'S':
        for (let i = 0; i < v.length; i += 4) {
          const cp2x = rel ? cx + v[i] : v[i];
          const cp2y = rel ? cy + v[i + 1] : v[i + 1];
          const ex = rel ? cx + v[i + 2] : v[i + 2];
          const ey = rel ? cy + v[i + 3] : v[i + 3];
          const prev = lastCmd === 'C' || lastCmd === 'S';
          const cp1x = prev ? 2 * cx - lastCPX : cx;
          const cp1y = prev ? 2 * cy - lastCPY : cy;
          addPP(cx, cy, cp1x, cp1y, cp2x, cp2y, true, true);
          cx = ex; cy = ey;
          lastCPX = cp2x; lastCPY = cp2y;
        }
        break;

      case 'Q':
        for (let i = 0; i < v.length; i += 4) {
          const cpx = rel ? cx + v[i] : v[i];
          const cpy = rel ? cy + v[i + 1] : v[i + 1];
          const ex = rel ? cx + v[i + 2] : v[i + 2];
          const ey = rel ? cy + v[i + 3] : v[i + 3];
          const cp1x = cx + (2 / 3) * (cpx - cx);
          const cp1y = cy + (2 / 3) * (cpy - cy);
          const cp2x = ex + (2 / 3) * (cpx - ex);
          const cp2y = ey + (2 / 3) * (cpy - ey);
          addPP(cx, cy, cp1x, cp1y, cp2x, cp2y, true, true);
          cx = ex; cy = ey;
          lastCPX = cpx; lastCPY = cpy;
        }
        break;

      case 'Z': {
        if (pathpoints.length > 0) {
          const first = pathpoints[0];
          if (cx !== first.P.x || cy !== first.P.y) {
            addPP(cx, cy, cx, cy, first.P.x, first.P.y, false, true);
          }
        }
        cx = sx; cy = sy;
        shapes.push(makeShape(pathpoints.splice(0)));
        break;
      }
    }

    lastCmd = cmd.command;
  }

  // Flush remaining points
  if (pathpoints.length > 0) {
    shapes.push(makeShape(pathpoints));
  }

  return shapes;
}

function tokenizeSVGPath(d: string): Array<{ command: string; isRelative: boolean; values: number[] }> {
  const commands: Array<{ command: string; isRelative: boolean; values: number[] }> = [];
  const regex = /([MmLlHhVvCcSsQqTtAaZz])([^MmLlHhVvCcSsQqTtAaZz]*)/g;
  let m: RegExpExecArray | null;

  while ((m = regex.exec(d)) !== null) {
    const letter = m[1];
    const isRel = letter === letter.toLowerCase() && letter !== 'z';
    const nums = m[2].trim()
      ? m[2].trim().split(/[\s,]+/).map(Number).filter((n) => !isNaN(n))
      : [];

    commands.push({
      command: letter.toUpperCase(),
      isRelative: isRel,
      values: nums,
    });
  }

  return commands;
}

function makeShape(pathpoints: PathPointData[]): ShapeData {
  return {
    name: 'Shape',
    path: {
      pathpoints,
      winding: 0,
      maxes: { xmin: 0, xmax: 0, ymin: 0, ymax: 0 },
    },
    visible: true,
    xlock: false,
    ylock: false,
    wlock: false,
    hlock: false,
    ratiolock: false,
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function unicodeToHex(unicode: string): string {
  // Handle ligature sequences like "f_i"
  if (unicode.includes('_')) {
    const parts = unicode.split('_');
    return parts.map((c) => {
      if (c.startsWith('U+') || c.startsWith('u+')) {
        return '0x' + c.substring(2).toUpperCase().padStart(4, '0');
      }
      if (c.length === 1) {
        return '0x' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0');
      }
      return c;
    }).join('');
  }

  if (unicode.startsWith('U+') || unicode.startsWith('u+')) {
    return '0x' + unicode.substring(2).toUpperCase().padStart(4, '0');
  }

  if (unicode.length === 1) {
    return '0x' + unicode.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0');
  }

  // Try parsing as hex directly
  if (unicode.startsWith('0x')) {
    return unicode;
  }

  return '0x' + unicode;
}

function hexToHTML(hex: string): string {
  try {
    const code = parseInt(hex, 16);
    return String.fromCharCode(code);
  } catch {
    return '';
  }
}

function num(val: unknown, fallback: number): number {
  if (typeof val === 'number' && !isNaN(val)) return val;
  if (typeof val === 'string') {
    const n = parseFloat(val);
    if (!isNaN(n)) return n;
  }
  return fallback;
}
