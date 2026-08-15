// ---------------------------------------------------------------------------
// Font Studio – OTF/TTF exporter (via opentype.js)
// ---------------------------------------------------------------------------

import type { GlyphrProjectData, GlyphData, ShapeData, PathData, PathPointData } from '../types';

// opentype.js is loaded at runtime
declare const opentype: any;

/**
 * Export a GlyphrProjectData as an OTF or TTF ArrayBuffer.
 *
 * @param project - the complete project data
 * @param format  - 'otf' for CFF outlines, 'ttf' for TrueType (glyf) outlines
 * @returns ArrayBuffer containing the compiled font
 */
export function exportOTF(
  project: GlyphrProjectData,
  format: 'otf' | 'ttf' = 'otf',
): ArrayBuffer {
  if (typeof opentype === 'undefined') {
    throw new Error(
      'opentype.js is not loaded. Add <script src="https://cdn.jsdelivr.net/npm/opentype.js/dist/opentype.min.js"></script> to your HTML.',
    );
  }

  const font = buildOpenTypeFont(project, format);
  const buffer = font.download(); // Returns ArrayBuffer in opentype.js
  return buffer;
}

/**
 * Export and trigger a browser download.
 */
export function exportOTFAndDownload(
  project: GlyphrProjectData,
  format: 'otf' | 'ttf' = 'otf',
): void {
  if (typeof opentype === 'undefined') {
    throw new Error(
      'opentype.js is not loaded. Add <script src="https://cdn.jsdelivr.net/npm/opentype.js/dist/opentype.min.js"></script> to your HTML.',
    );
  }

  const font = buildOpenTypeFont(project, format);
  const ext = format === 'otf' ? '.otf' : '.ttf';
  const filename = (project.projectsettings.name || 'font').replace(/[^a-zA-Z0-9]/g, '_') + ext;

  font.download(filename);
}

// ---------------------------------------------------------------------------
// Font builder
// ---------------------------------------------------------------------------

function buildOpenTypeFont(project: GlyphrProjectData, format: 'otf' | 'ttf'): any {
  const ps = project.projectsettings;
  const glyphs = project.glyphs;
  const kerning = project.kerning;

  // Build the glyph list for opentype.js
  // opentype.js expects glyph index 0 = .notdef
  const otGlyphs: any[] = [];

  // .notdef glyph (index 0)
  otGlyphs.push(new opentype.Glyph({
    name: '.notdef',
    unicode: 0,
    advanceWidth: ps.upm * 0.5,
    path: new opentype.Path(),
  }));

  // Space glyph (index 1)
  if (!glyphs['0x0020']) {
    otGlyphs.push(new opentype.Glyph({
      name: 'space',
      unicode: 0x0020,
      advanceWidth: ps.upm * 0.25,
      path: new opentype.Path(),
    }));
  }

  // Sort glyphs by unicode
  const sortedHexes = Object.keys(glyphs).sort((a, b) => {
    return parseInt(a, 16) - parseInt(b, 16);
  });

  for (const hex of sortedHexes) {
    const glyph = glyphs[hex];
    if (!glyph) continue;

    const codePoint = parseInt(hex, 16);
    const advanceWidth = glyph.isautowide
      ? calcAutoWidth(glyph, ps)
      : glyph.glyphwidth;

    const path = convertGlyphToOTPath(glyph, ps);

    // Create the opentype.js glyph
    const otGlyph = new opentype.Glyph({
      name: glyph.name || hexToChar(codePoint) || hex,
      unicode: codePoint,
      advanceWidth: Math.round(advanceWidth),
      path,
    });

    // Set xMin, yMin, xMax, yMax from glyph maxes if available
    if (glyph.shapes.length > 0) {
      const m = calcGlyphMaxes(glyph);
      if (m) {
        otGlyph.xMin = Math.round(m.xmin);
        otGlyph.yMin = Math.round(m.ymin);
        otGlyph.xMax = Math.round(m.xmax);
        otGlyph.yMax = Math.round(m.ymax);
      }
    }

    otGlyphs.push(otGlyph);
  }

  // Create the font
  const font = new opentype.Font({
    familyName: ps.name || 'Untitled',
    styleName: 'Regular',
    unitsPerEm: ps.upm,
    ascender: ps.ascender,
    descender: ps.descender,
    glyphs: otGlyphs,
  });

  // Set OS/2 table values
  if (font.tables?.os2) {
    font.tables.os2.sTypoAscender = ps.ascender;
    font.tables.os2.sTypoDescender = ps.descender;
    font.tables.os2.sTypoLineGap = ps.linegap || 0;
    font.tables.os2.usWinAscent = ps.ascender;
    font.tables.os2.usWinDescent = Math.abs(ps.descender);
    font.tables.os2.sCapHeight = ps.capheight || Math.round(ps.upm * 0.7);
    font.tables.os2.sxHeight = ps.xheight || Math.round(ps.upm * 0.5);
    font.tables.os2.usWeightClass = ps.stemweight || 400;
  }

  // Set head table
  if (font.tables?.head) {
    font.tables.head.unitsPerEm = ps.upm;
  }

  // Set hhea table
  if (font.tables?.hhea) {
    font.tables.hhea.ascent = ps.ascender;
    font.tables.hhea.descent = ps.descender;
    font.tables.hhea.lineGap = ps.linegap || 0;
  }

  // Set name table
  if (font.names) {
    font.names.fontFamily = { en: ps.name };
    font.names.preferredFamily = { en: ps.name };
    if (project.metadata.copyright) {
      font.names.copyright = { en: project.metadata.copyright };
    }
    if (project.metadata.description) {
      font.names.description = { en: project.metadata.description };
    }
    if (project.metadata.version) {
      font.names.version = { en: project.metadata.version };
    }
  }

  // Add kerning pairs
  addKerning(font, kerning, glyphs);

  return font;
}

// ---------------------------------------------------------------------------
// Glyph → OpenType path conversion
// ---------------------------------------------------------------------------

function convertGlyphToOTPath(glyph: GlyphData, ps: any): any {
  const path = new opentype.Path();

  for (const shape of glyph.shapes) {
    if (!isShapeVisible(shape)) continue;
    if (isComponentInstance(shape)) {
      // Component instances would need to be flattened first
      continue;
    }

    const s = shape as ShapeData;
    if (s.path && s.path.pathpoints.length > 0) {
      convertPathToOT(s.path, path, ps);
    }
  }

  return path;
}

function convertPathToOT(
  fsPath: PathData,
  otPath: any,
  ps: any,
): void {
  const pps = fsPath.pathpoints;
  if (pps.length === 0) return;

  const precision = ps.roundotfvalues ? 0 : 2;
  const round = (v: number) => Math.round(v * Math.pow(10, precision)) / Math.pow(10, precision);

  // Start at first point
  otPath.moveTo(round(pps[0].P.x), round(pps[0].P.y));

  for (let i = 0; i < pps.length; i++) {
    const p1 = pps[i];
    const p2 = pps[(i + 1) % pps.length];

    // Get handles
    const h2x = p1.useh2 ? round(p1.H2.x) : round(p1.P.x);
    const h2y = p1.useh2 ? round(p1.H2.y) : round(p1.P.y);
    const h1x = p2.useh1 ? round(p2.H1.x) : round(p2.P.x);
    const h1y = p2.useh1 ? round(p2.H1.y) : round(p2.P.y);
    const px = round(p2.P.x);
    const py = round(p2.P.y);

    // Check if this is a line (all control points equal to endpoints)
    const isLine =
      h2x === round(p1.P.x) && h2y === round(p1.P.y) &&
      h1x === px && h1y === py;

    if (isLine) {
      otPath.lineTo(px, py);
    } else {
      otPath.curveTo(h2x, h2y, h1x, h1y, px, py);
    }
  }

  otPath.close();
}

// ---------------------------------------------------------------------------
// Kerning
// ---------------------------------------------------------------------------

function addKerning(
  font: any,
  kerning: Record<string, any>,
  glyphs: Record<string, GlyphData>,
): void {
  for (const kernId of Object.keys(kerning)) {
    const hk = kerning[kernId];
    if (!hk) continue;

    // For single-pair kerning (one left glyph, one right glyph)
    if (hk.leftgroup.length === 1 && hk.rightgroup.length === 1) {
      const leftCode = parseInt(hk.leftgroup[0], 16);
      const rightCode = parseInt(hk.rightgroup[0], 16);

      if (!isNaN(leftCode) && !isNaN(rightCode)) {
        try {
          font.addKerning([leftCode, rightCode], hk.value);
        } catch {
          // Some glyphs might not exist in the font
        }
      }
    } else {
      // Group kerning: apply to all pairs
      for (const leftHex of hk.leftgroup) {
        for (const rightHex of hk.rightgroup) {
          const leftCode = parseInt(leftHex, 16);
          const rightCode = parseInt(rightHex, 16);

          if (!isNaN(leftCode) && !isNaN(rightCode)) {
            try {
              font.addKerning([leftCode, rightCode], hk.value);
            } catch {
              // Skip missing glyphs
            }
          }
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function calcAutoWidth(glyph: GlyphData, ps: any): number {
  // Estimate advance width from LSB + glyph width + RSB
  const m = calcGlyphMaxes(glyph);
  if (!m) return ps.upm * 0.5;

  const width = m.xmax - m.xmin;
  const lsb = typeof glyph.leftsidebearing === 'number' ? glyph.leftsidebearing : ps.defaultlsb || 0;
  const rsb = typeof glyph.rightsidebearing === 'number' ? glyph.rightsidebearing : ps.defaultrsb || 0;

  return Math.max(width + lsb + rsb, 0);
}

function calcGlyphMaxes(glyph: GlyphData): { xmin: number; xmax: number; ymin: number; ymax: number } | null {
  let xmin = Infinity, xmax = -Infinity, ymin = Infinity, ymax = -Infinity;

  for (const shape of glyph.shapes) {
    if (isComponentInstance(shape)) continue;
    const s = shape as ShapeData;
    if (!s.path) continue;

    for (const pp of s.path.pathpoints) {
      xmin = Math.min(xmin, pp.P.x);
      xmax = Math.max(xmax, pp.P.x);
      ymin = Math.min(ymin, pp.P.y);
      ymax = Math.max(ymax, pp.P.y);
      if (pp.useh1) {
        xmin = Math.min(xmin, pp.H1.x);
        xmax = Math.max(xmax, pp.H1.x);
        ymin = Math.min(ymin, pp.H1.y);
        ymax = Math.max(ymax, pp.H1.y);
      }
      if (pp.useh2) {
        xmin = Math.min(xmin, pp.H2.x);
        xmax = Math.max(xmax, pp.H2.x);
        ymin = Math.min(ymin, pp.H2.y);
        ymax = Math.max(ymax, pp.H2.y);
      }
    }
  }

  if (xmin === Infinity) return null;
  return { xmin, xmax, ymin, ymax };
}

function isShapeVisible(shape: any): boolean {
  return shape.visible !== false;
}

function isComponentInstance(shape: any): boolean {
  return shape.link !== undefined || shape.objtype === 'componentinstance';
}

function hexToChar(codePoint: number): string {
  try {
    if (codePoint < 0x20) return '';
    return String.fromCodePoint(codePoint);
  } catch {
    return '';
  }
}
