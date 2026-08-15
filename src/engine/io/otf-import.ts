// ---------------------------------------------------------------------------
// Font Studio – OTF/TTF importer (via opentype.js)
// ---------------------------------------------------------------------------

import type {
  GlyphrProjectData,
  GlyphData,
  ShapeData,
  PathData,
  PathPointData,
  CoordData,
  HKernData,
} from '../types';

// opentype.js is loaded at runtime; we type it here for safety
declare const opentype: any;

/**
 * Import an OTF or TTF font file from an ArrayBuffer.
 *
 * Uses opentype.js for parsing, then maps the glyph data into
 * Font Studio's internal representation.
 *
 * @param buffer - raw font file bytes
 * @returns complete GlyphrProjectData
 */
export function importOTF(buffer: ArrayBuffer): GlyphrProjectData {
  if (typeof opentype === 'undefined') {
    throw new Error(
      'opentype.js is not loaded. Add <script src="https://cdn.jsdelivr.net/npm/opentype.js/dist/opentype.min.js"></script> to your HTML.',
    );
  }

  const font = opentype.parse(buffer);
  return convertFontToProject(font);
}

// ---------------------------------------------------------------------------
// Conversion
// ---------------------------------------------------------------------------

function convertFontToProject(font: any): GlyphrProjectData {
  const ps = buildProjectSettings(font);
  const metadata = buildMetadata(font);
  const glyphs: Record<string, GlyphData> = {};
  const kerning: Record<string, HKernData> = {};

  // Convert glyphs
  for (let i = 0; i < font.glyphs.length; i++) {
    const otGlyph = font.glyphs.get(i);
    if (!otGlyph) continue;

    const unicodes = otGlyph.unicodes;
    if (!unicodes || unicodes.length === 0) continue;

    for (const codePoint of unicodes) {
      const hex = decToHex(codePoint);
      const glyphData = convertGlyph(otGlyph, font, ps);
      if (glyphData) {
        glyphs[hex] = glyphData;
      }
    }
  }

  // Convert kerning
  if (font.kerningPairs) {
    let kernIndex = 0;
    for (const pair of font.kerningPairs) {
      const leftHex = decToHex(pair.left);
      const rightHex = decToHex(pair.right);

      kerning[`hkern_${kernIndex}`] = {
        leftgroup: [leftHex],
        rightgroup: [rightHex],
        value: pair.value,
      };
      kernIndex++;
    }
  }

  return {
    projectsettings: ps,
    metadata,
    glyphs,
    ligatures: {},
    kerning,
    components: {},
  };
}

// ---------------------------------------------------------------------------
// Glyph conversion
// ---------------------------------------------------------------------------

function convertGlyph(
  otGlyph: any,
  font: any,
  ps: any,
): GlyphData | null {
  const hex = otGlyph.unicodes?.length
    ? decToHex(otGlyph.unicodes[0])
    : '';
  if (!hex) return null;

  const shapes: ShapeData[] = [];
  const path = otGlyph.path;

  if (path && path.commands && path.commands.length > 0) {
    const pathpoints = convertOTPath(path);
    if (pathpoints.length > 0) {
      shapes.push({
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
      });
    }
  }

  const advanceWidth = otGlyph.advanceWidth || 0;
  const lsb = otGlyph.leftSideBearing || 0;

  return {
    hex,
    name: otGlyph.name || '',
    glyphhtml: hexToHTML(hex),
    isautowide: false,
    glyphwidth: advanceWidth,
    leftsidebearing: lsb,
    rightsidebearing: false,
    ratiolock: false,
    shapes,
    usedin: [],
    contextglyphs: '',
  };
}

function convertOTPath(otPath: any): PathPointData[] {
  const points: PathPointData[] = [];
  const commands = otPath.commands;

  if (!commands || commands.length === 0) return points;

  let cx = 0, cy = 0;

  // Build a list of on-curve points with their incoming/outgoing handles
  interface OnCurvePoint {
    x: number; y: number;
    h1x: number; h1y: number; useh1: boolean;
    h2x: number; h2y: number; useh2: boolean;
  }

  const onCurvePoints: OnCurvePoint[] = [];
  let pendingHandle: { x: number; y: number } | null = null;

  for (const cmd of commands) {
    switch (cmd.type) {
      case 'M':
        if (pendingHandle) {
          // Flush previous point with outgoing handle
        }
        cx = cmd.x;
        cy = cmd.y;
        onCurvePoints.push({
          x: cx, y: cy,
          h1x: cx, h1y: cy, useh1: false,
          h2x: cx, h2y: cy, useh2: false,
        });
        pendingHandle = null;
        break;

      case 'L':
        if (pendingHandle) {
          // Previous point had an outgoing handle (unusual but possible)
          const prev = onCurvePoints[onCurvePoints.length - 1];
          if (prev) {
            prev.h2x = pendingHandle.x;
            prev.h2y = pendingHandle.y;
            prev.useh2 = true;
          }
          pendingHandle = null;
        }
        cx = cmd.x;
        cy = cmd.y;
        onCurvePoints.push({
          x: cx, y: cy,
          h1x: cx, h1y: cy, useh1: false,
          h2x: cx, h2y: cy, useh2: false,
        });
        break;

      case 'C':
        if (pendingHandle) {
          const prev = onCurvePoints[onCurvePoints.length - 1];
          if (prev) {
            prev.h2x = pendingHandle.x;
            prev.h2y = pendingHandle.y;
            prev.useh2 = true;
          }
        }
        // cp1 is the outgoing handle from the current point
        pendingHandle = { x: cmd.x1, y: cmd.y1 };
        cx = cmd.x;
        cy = cmd.y;
        onCurvePoints.push({
          x: cx, y: cy,
          h1x: cmd.x2, h1y: cmd.y2, useh1: true,
          h2x: cx, h2y: cy, useh2: false,
        });
        break;

      case 'Q':
        // Convert quadratic to cubic: approximate
        if (pendingHandle) {
          const prev = onCurvePoints[onCurvePoints.length - 1];
          if (prev) {
            prev.h2x = pendingHandle.x;
            prev.h2y = pendingHandle.y;
            prev.useh2 = true;
          }
        }
        // Quadratic control point → approximate as cubic handles
        const qcx = cmd.x1;
        const qcy = cmd.y1;
        const prevPt = onCurvePoints[onCurvePoints.length - 1];
        if (prevPt) {
          prevPt.h2x = prevPt.x + (2 / 3) * (qcx - prevPt.x);
          prevPt.h2y = prevPt.y + (2 / 3) * (qcy - prevPt.y);
          prevPt.useh2 = true;
        }
        cx = cmd.x;
        cy = cmd.y;
        onCurvePoints.push({
          x: cx, y: cy,
          h1x: cx + (2 / 3) * (qcx - cx),
          h1y: cy + (2 / 3) * (qcy - cy),
          useh1: true,
          h2x: cx, h2y: cy, useh2: false,
        });
        pendingHandle = null;
        break;

      case 'Z':
        if (pendingHandle) {
          const prev = onCurvePoints[onCurvePoints.length - 1];
          if (prev) {
            prev.h2x = pendingHandle.x;
            prev.h2y = pendingHandle.y;
            prev.useh2 = true;
          }
          pendingHandle = null;
        }
        // Close path: connect last point's outgoing handle to first point's incoming handle
        if (onCurvePoints.length > 1) {
          const first = onCurvePoints[0];
          const last = onCurvePoints[onCurvePoints.length - 1];
          // The first point's H1 should be the last point's outgoing handle
          if (last.h2x !== last.x || last.h2y !== last.y) {
            // Already set above
          }
        }
        break;
    }
  }

  // Convert to PathPointData
  for (const pt of onCurvePoints) {
    points.push({
      P: { x: pt.x, y: pt.y, xlock: false, ylock: false },
      H1: { x: pt.h1x, y: pt.h1y, xlock: false, ylock: false },
      H2: { x: pt.h2x, y: pt.h2y, xlock: false, ylock: false },
      type: 'corner',
      useh1: pt.useh1,
      useh2: pt.useh2,
    });
  }

  return points;
}

// ---------------------------------------------------------------------------
// Project settings & metadata from opentype.js
// ---------------------------------------------------------------------------

function buildProjectSettings(font: any) {
  const os2 = font.tables?.os2 || {};
  const head = font.tables?.head || {};
  const hhea = font.tables?.hhea || {};

  const upm = font.unitsPerEm || 1000;
  const ascender = hhea.ascent || os2.sTypoAscender || Math.round(upm * 0.8);
  const descender = hhea.descent || os2.sTypoDescender || -Math.round(upm * 0.2);

  return {
    name: font.names?.fontFamily?.en || font.names?.preferredFamily?.en || 'Imported Font',
    namehtml: '',
    upm,
    ascender,
    capheight: os2.sCapHeight || Math.round(upm * 0.7),
    xheight: os2.sxHeight || Math.round(upm * 0.5),
    descender,
    overshoot: 10,
    linegap: hhea.lineGap || os2.sTypoLineGap || 0,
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
    stemweight: os2.usWeightClass || 400,
    selectsort: 'unicode' as const,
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
    italicangle: font.tables?.post?.italicAngle || 0,
    griddivisions: 10,
    glyphrange: {
      basiclatin: true,
      latinsupplement: true,
      latinextendeda: true,
      latinextendedb: true,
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

function buildMetadata(font: any) {
  const names = font.names || {};
  return {
    designer: getFontName(names.designer) || getFontName(names.designerURL) || '',
    designerurl: getFontName(names.designerURL) || '',
    foundry: getFontName(names.foundry) || '',
    foundryurl: '',
    license: getFontName(names.license) || '',
    licenseurl: getFontName(names.licenseURL) || '',
    version: getFontName(names.version) || font.tables?.head?.fontRevision?.toString() || '',
    description: getFontName(names.description) || '',
    copyright: getFontName(names.copyright) || '',
    trademark: getFontName(names.trademark) || '',
    category: '',
    subcategory: '',
    created: '',
    modified: '',
  };
}

function getFontName(nameTable: any): string {
  if (!nameTable) return '';
  if (nameTable.en) return nameTable.en;
  if (nameTable['en']) return nameTable['en'];
  const keys = Object.keys(nameTable);
  if (keys.length > 0) return nameTable[keys[0]];
  return '';
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function decToHex(dec: number): string {
  return '0x' + dec.toString(16).toUpperCase().padStart(4, '0');
}

function hexToHTML(hex: string): string {
  try {
    const code = parseInt(hex, 16);
    return String.fromCharCode(code);
  } catch {
    return '';
  }
}
