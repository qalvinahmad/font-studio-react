// ---------------------------------------------------------------------------
// Font Studio – SVG Font format exporter
// ---------------------------------------------------------------------------

import type { GlyphrProjectData, GlyphData, ShapeData, PathData, PathPointData } from '../types';

/**
 * Export a GlyphrProjectData as an SVG Font XML string.
 *
 * @param project - the complete project data
 * @returns SVG Font XML string
 */
export function exportSVGFont(project: GlyphrProjectData): string {
  const ps = project.projectsettings;
  const glyphs = project.glyphs;
  const kerning = project.kerning;

  const lines: string[] = [];

  lines.push('<?xml version="1.0" standalone="no"?>');
  lines.push('<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd" >');
  lines.push('<svg xmlns="http://www.w3.org/2000/svg">');
  lines.push('<defs>');
  lines.push('<font id="' + escapeXmlAttr(ps.name) + '" horiz-adv-x="' + getDefaultAdvanceWidth(project) + '">');

  // Font face metadata
  lines.push('  <font-face');
  lines.push('    font-family="' + escapeXmlAttr(ps.name) + '"');
  lines.push('    units-per-em="' + ps.upm + '"');
  lines.push('    ascent="' + ps.ascender + '"');
  lines.push('    descent="' + ps.descender + '"');
  if (ps.capheight) lines.push('    cap-height="' + ps.capheight + '"');
  if (ps.xheight) lines.push('    x-height="' + ps.xheight + '"');
  lines.push('    panose-0="0 0 0 0 0 0 0 0 0 0"');
  lines.push('    slope="0"');
  lines.push('    stemv="' + (ps.stemweight || 80) + '"');
  lines.push('    charset="');

  // Generate charset
  const sortedGlyphs = Object.keys(glyphs).sort();
  for (let i = 0; i < sortedGlyphs.length; i++) {
    const hex = sortedGlyphs[i];
    const char = hexToChar(hex);
    if (char) lines.push(char);
  }
  lines.push('"');
  lines.push('  />');

  // Metadata from project metadata
  if (project.metadata.copyright) {
    lines.push('  <metadata>');
    lines.push('    <copyright>' + escapeXmlText(project.metadata.copyright) + '</copyright>');
    lines.push('  </metadata>');
  }

  lines.push('');

  // Glyphs
  for (const hex of sortedGlyphs) {
    const glyph = glyphs[hex];
    if (!glyph) continue;

    const unicode = hexToChar(hex);
    if (!unicode) continue;

    const advanceWidth = glyph.isautowide
      ? getDefaultAdvanceWidth(project)
      : glyph.glyphwidth;

    let glyphLine = '  <glyph';
    glyphLine += ' unicode="' + escapeXmlAttr(unicode) + '"';
    if (glyph.name) glyphLine += ' glyph-name="' + escapeXmlAttr(glyph.name) + '"';
    glyphLine += ' horiz-adv-x="' + Math.round(advanceWidth) + '"';

    // Generate path data
    const pathData = generateGlyphPathData(glyph);
    if (pathData) {
      glyphLine += ' d="' + pathData + '"';
    }

    glyphLine += '/>';
    lines.push(glyphLine);
  }

  lines.push('');

  // Kerning
  const kernKeys = Object.keys(kerning);
  if (kernKeys.length > 0) {
    for (const kernId of kernKeys) {
      const hk = kerning[kernId];
      if (!hk) continue;

      const leftUnicode = hk.leftgroup.map((hex) => hexToChar(hex)).filter(Boolean).join(',');
      const rightUnicode = hk.rightgroup.map((hex) => hexToChar(hex)).filter(Boolean).join(',');

      if (leftUnicode && rightUnicode) {
        lines.push('  <hkern u1="' + escapeXmlAttr(leftUnicode) + '" u2="' + escapeXmlAttr(rightUnicode) + '" k="' + hk.value + '"/>');
      }
    }
  }

  lines.push('</font>');
  lines.push('</defs>');
  lines.push('</svg>');

  return lines.join('\n');
}

// ---------------------------------------------------------------------------
// Path data generation
// ---------------------------------------------------------------------------

function generateGlyphPathData(glyph: GlyphData): string {
  const parts: string[] = [];

  for (const shape of glyph.shapes) {
    if (!isShapeVisible(shape)) continue;
    if (isComponentInstance(shape)) continue;

    const s = shape as ShapeData;
    if (s.path && s.path.pathpoints.length > 0) {
      const d = pathToSVGData(s.path);
      if (d) parts.push(d);
    }
  }

  return parts.join(' ');
}

function pathToSVGData(path: PathData): string {
  const pps = path.pathpoints;
  if (pps.length === 0) return '';

  const precision = 3;
  const parts: string[] = [];

  // Move to first point
  parts.push(
    'M' + r(pps[0].P.x, precision) + ',' + r(pps[0].P.y, precision),
  );

  // Curve segments
  for (let i = 0; i < pps.length; i++) {
    const p1 = pps[i];
    const p2 = pps[(i + 1) % pps.length];

    const h2x = p1.useh2 ? p1.H2.x : p1.P.x;
    const h2y = p1.useh2 ? p1.H2.y : p1.P.y;
    const h1x = p2.useh1 ? p2.H1.x : p2.P.x;
    const h1y = p2.useh1 ? p2.H1.y : p2.P.y;

    parts.push(
      'C' +
      r(h2x, precision) + ',' + r(h2y, precision) + ',' +
      r(h1x, precision) + ',' + r(h1y, precision) + ',' +
      r(p2.P.x, precision) + ',' + r(p2.P.y, precision),
    );
  }

  parts.push('Z');
  return parts.join('');
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function r(val: number, precision: number): string {
  const factor = Math.pow(10, precision);
  return String(Math.round(val * factor) / factor);
}

function getDefaultAdvanceWidth(project: GlyphrProjectData): number {
  const glyphs = project.glyphs;
  // Use space glyph width if available, otherwise use UPM * 0.5
  const spaceGlyph = glyphs['0x0020'];
  if (spaceGlyph && !spaceGlyph.isautowide) {
    return spaceGlyph.glyphwidth;
  }
  return Math.round(project.projectsettings.upm * 0.5);
}

function hexToChar(hex: string): string {
  try {
    const code = parseInt(hex, 16);
    if (isNaN(code) || code < 0x20) return '';
    // Skip control characters
    if (code >= 0x7F && code < 0xA0) return '';
    return String.fromCodePoint(code);
  } catch {
    return '';
  }
}

function isShapeVisible(shape: ShapeData | any): boolean {
  return shape.visible !== false;
}

function isComponentInstance(shape: any): boolean {
  return shape.link !== undefined || shape.objtype === 'componentinstance';
}

function escapeXmlAttr(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeXmlText(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
