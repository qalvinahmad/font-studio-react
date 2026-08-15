// ---------------------------------------------------------------------------
// Font Studio – Font QA (quality assurance) engine
// ---------------------------------------------------------------------------

import type { GlyphrProjectData, GlyphData, ShapeData, PathData, PathPointData, HKernData, Maxes } from '../types';

export interface QAIssue {
  severity: 'error' | 'warning' | 'info';
  category: string;
  message: string;
  hex?: string;
  glyphName?: string;
  details?: string;
}

export interface QAReport {
  totalGlyphs: number;
  totalIssues: number;
  issues: QAIssue[];
  summary: {
    errors: number;
    warnings: number;
    info: number;
  };
  timestamp: string;
}

/**
 * Run a full QA check on a font project.
 *
 * @param project - the complete project data
 * @returns QAReport with all found issues
 */
export function runFontQA(project: GlyphrProjectData): QAReport {
  const issues: QAIssue[] = [];
  const ps = project.projectsettings;

  // 1. Check for missing glyphs in Basic Latin
  checkMissingBasicLatin(project, issues);

  // 2. Check for empty glyphs
  checkEmptyGlyphs(project, issues);

  // 3. Check for inconsistent metrics
  checkMetricsConsistency(project, issues);

  // 4. Check for overlapping points (same position)
  checkOverlappingPoints(project, issues);

  // 5. Check for off-curve points on lines
  checkUnnecessaryHandles(project, issues);

  // 6. Check for non-integer coordinates
  checkNonIntegerCoords(project, issues);

  // 7. Check for glyph width consistency
  checkWidthConsistency(project, issues);

  // 8. Check for broken component references
  checkBrokenComponents(project, issues);

  // 9. Check for self-intersecting paths (basic check)
  checkSelfIntersections(project, issues);

  // 10. Check for duplicate glyphs
  checkDuplicateGlyphs(project, issues);

  // 11. Check for missing kerning
  checkKerningCoverage(project, issues);

  // 12. Check project settings
  checkProjectSettings(project, issues);

  // 13. Check for zero-width paths
  checkZeroWidthPaths(project, issues);

  // 14. Check for paths with winding issues
  checkWindingIssues(project, issues);

  // 15. Check for extreme coordinates (too large or too small)
  checkExtremeCoordinates(project, issues);

  const errors = issues.filter((i) => i.severity === 'error').length;
  const warnings = issues.filter((i) => i.severity === 'warning').length;
  const info = issues.filter((i) => i.severity === 'info').length;

  return {
    totalGlyphs: Object.keys(project.glyphs).length,
    totalIssues: issues.length,
    issues,
    summary: { errors, warnings, info },
    timestamp: new Date().toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Individual checks
// ---------------------------------------------------------------------------

function checkMissingBasicLatin(project: GlyphrProjectData, issues: QAIssue[]): void {
  const basicLatin = [
    '0x0041', '0x0042', '0x0043', '0x0044', '0x0045', '0x0046', '0x0047',
    '0x0048', '0x0049', '0x004A', '0x004B', '0x004C', '0x004D', '0x004E',
    '0x004F', '0x0050', '0x0051', '0x0052', '0x0053', '0x0054', '0x0055',
    '0x0056', '0x0057', '0x0058', '0x0059', '0x005A',
    '0x0061', '0x0062', '0x0063', '0x0064', '0x0065', '0x0066', '0x0067',
    '0x0068', '0x0069', '0x006A', '0x006B', '0x006C', '0x006D', '0x006E',
    '0x006F', '0x0070', '0x0071', '0x0072', '0x0073', '0x0074', '0x0075',
    '0x0076', '0x0077', '0x0078', '0x0079', '0x007A',
    '0x0020', '0x002E', '0x002C', '0x003A', '0x003B', '0x0021', '0x003F',
  ];

  const missing: string[] = [];
  for (const hex of basicLatin) {
    const g = project.glyphs[hex];
    if (!g || g.shapes.length === 0) {
      const char = hexToChar(hex);
      missing.push(`${hex} (${char || '?'})`);
    }
  }

  if (missing.length > 0) {
    issues.push({
      severity: 'warning',
      category: 'Missing Glyphs',
      message: `Missing ${missing.length} Basic Latin glyphs`,
      details: missing.join(', '),
    });
  }
}

function checkEmptyGlyphs(project: GlyphrProjectData, issues: QAIssue[]): void {
  const empty: string[] = [];

  for (const [hex, glyph] of Object.entries(project.glyphs)) {
    if (glyph.shapes.length === 0 && !isWhitespaceGlyph(hex)) {
      const name = glyph.name || hexToChar(hex) || hex;
      empty.push(`${hex} (${name})`);
    }
  }

  if (empty.length > 0) {
    issues.push({
      severity: 'warning',
      category: 'Empty Glyphs',
      message: `${empty.length} glyphs have no shapes`,
      details: empty.slice(0, 20).join(', ') + (empty.length > 20 ? '...' : ''),
    });
  }
}

function checkMetricsConsistency(project: GlyphrProjectData, issues: QAIssue[]): void {
  const widths = new Map<number, string[]>();

  for (const [hex, glyph] of Object.entries(project.glyphs)) {
    if (glyph.glyphwidth > 0) {
      const w = Math.round(glyph.glyphwidth);
      if (!widths.has(w)) widths.set(w, []);
      widths.get(w)!.push(hex);
    }
  }

  // Check if most glyphs have different widths (potential inconsistency)
  if (widths.size > 5) {
    const sortedWidths = Array.from(widths.entries()).sort((a, b) => b[1].length - a[1].length);
    const mostCommon = sortedWidths[0];
    const outliers = sortedWidths.filter(([w, glyphs]) =>
      w !== mostCommon[0] && glyphs.length > 3,
    );

    if (outliers.length > 0) {
      issues.push({
        severity: 'info',
        category: 'Metrics',
        message: `Found ${widths.size} different glyph widths. Most common: ${mostCommon[0]} (${mostCommon[1].length} glyphs)`,
        details: outliers.map(([w, glyphs]) => `Width ${w}: ${glyphs.length} glyphs`).join('; '),
      });
    }
  }
}

function checkOverlappingPoints(project: GlyphrProjectData, issues: QAIssue[]): void {
  let overlapCount = 0;
  const examples: string[] = [];

  for (const [hex, glyph] of Object.entries(project.glyphs)) {
    for (const shape of glyph.shapes) {
      if (isComponentInstance(shape)) continue;
      const s = shape as ShapeData;
      if (!s.path) continue;

      const points = s.path.pathpoints;
      for (let i = 0; i < points.length; i++) {
        for (let j = i + 1; j < points.length; j++) {
          const dx = points[i].P.x - points[j].P.x;
          const dy = points[i].P.y - points[j].P.y;
          if (Math.abs(dx) < 1 && Math.abs(dy) < 1) {
            overlapCount++;
            if (examples.length < 5) {
              examples.push(`${hex} at (${Math.round(points[i].P.x)}, ${Math.round(points[i].P.y)})`);
            }
          }
        }
      }
    }
  }

  if (overlapCount > 0) {
    issues.push({
      severity: 'warning',
      category: 'Overlapping Points',
      message: `Found ${overlapCount} pairs of overlapping points`,
      details: examples.join('; '),
    });
  }
}

function checkUnnecessaryHandles(project: GlyphrProjectData, issues: QAIssue[]): void {
  let count = 0;

  for (const [hex, glyph] of Object.entries(project.glyphs)) {
    for (const shape of glyph.shapes) {
      if (isComponentInstance(shape)) continue;
      const s = shape as ShapeData;
      if (!s.path) continue;

      for (const pp of s.path.pathpoints) {
        if (pp.useh1 && pp.H1.x === pp.P.x && pp.H1.y === pp.P.y) count++;
        if (pp.useh2 && pp.H2.x === pp.P.x && pp.H2.y === pp.P.y) count++;
      }
    }
  }

  if (count > 10) {
    issues.push({
      severity: 'info',
      category: 'Handle Usage',
      message: `Found ${count} handles that are identical to their anchor point`,
      details: 'These handles have no visual effect and can be disabled.',
    });
  }
}

function checkNonIntegerCoords(project: GlyphrProjectData, issues: QAIssue[]): void {
  let count = 0;
  const examples: string[] = [];

  for (const [hex, glyph] of Object.entries(project.glyphs)) {
    for (const shape of glyph.shapes) {
      if (isComponentInstance(shape)) continue;
      const s = shape as ShapeData;
      if (!s.path) continue;

      for (const pp of s.path.pathpoints) {
        if (!isInteger(pp.P.x) || !isInteger(pp.P.y)) {
          count++;
          if (examples.length < 5) {
            examples.push(`${hex}: (${pp.P.x}, ${pp.P.y})`);
          }
        }
      }
    }
  }

  if (count > 0) {
    issues.push({
      severity: 'info',
      category: 'Non-Integer Coordinates',
      message: `Found ${count} non-integer coordinates`,
      details: examples.join('; '),
    });
  }
}

function checkWidthConsistency(project: GlyphrProjectData, issues: QAIssue[]): void {
  const ps = project.projectsettings;
  const autoWidths: string[] = [];
  const fixedWidths: string[] = [];

  for (const [hex, glyph] of Object.entries(project.glyphs)) {
    if (glyph.isautowide) {
      autoWidths.push(hex);
    } else {
      fixedWidths.push(hex);
    }
  }

  if (autoWidths.length > 0 && fixedWidths.length > 0) {
    issues.push({
      severity: 'info',
      category: 'Width Mode',
      message: `Mixed width modes: ${autoWidths.length} auto-width, ${fixedWidths.length} fixed-width glyphs`,
    });
  }
}

function checkBrokenComponents(project: GlyphrProjectData, issues: QAIssue[]): void {
  const broken: string[] = [];

  for (const [hex, glyph] of Object.entries(project.glyphs)) {
    for (const shape of glyph.shapes) {
      if (isComponentInstance(shape)) {
        const ci = shape as any;
        const link = ci.link;
        if (link && !project.glyphs[link] && !project.components[link]) {
          broken.push(`${hex} → ${link}`);
        }
      }
    }
  }

  if (broken.length > 0) {
    issues.push({
      severity: 'error',
      category: 'Broken Components',
      message: `Found ${broken.length} broken component references`,
      details: broken.join('; '),
    });
  }
}

function checkSelfIntersections(project: GlyphrProjectData, issues: QAIssue[]): void {
  // Basic check: look for paths where the winding number calculation
  // might indicate self-intersection (simplified)
  let count = 0;

  for (const [hex, glyph] of Object.entries(project.glyphs)) {
    for (const shape of glyph.shapes) {
      if (isComponentInstance(shape)) continue;
      const s = shape as ShapeData;
      if (!s.path || s.path.pathpoints.length < 3) continue;

      // Simple self-intersection heuristic: check if any two non-adjacent
      // segments cross each other (bounding box pre-check)
      const m = s.path.pathpoints.reduce(
        (acc, pp) => ({
          xmin: Math.min(acc.xmin, pp.P.x),
          xmax: Math.max(acc.xmax, pp.P.x),
          ymin: Math.min(acc.ymin, pp.P.y),
          ymax: Math.max(acc.ymax, pp.P.y),
        }),
        { xmin: Infinity, xmax: -Infinity, ymin: Infinity, ymax: -Infinity },
      );

      const w = m.xmax - m.xmin;
      const h = m.ymax - m.ymin;
      if (w > 0 && h > 0) {
        const area = w * h;
        const pointArea = s.path.pathpoints.length * 100;
        // Very rough heuristic for potential self-intersection
        if (pointArea > area * 2 && s.path.pathpoints.length > 8) {
          count++;
        }
      }
    }
  }

  if (count > 0) {
    issues.push({
      severity: 'warning',
      category: 'Potential Self-Intersection',
      message: `${count} paths may have self-intersections (requires manual review)`,
    });
  }
}

function checkDuplicateGlyphs(project: GlyphrProjectData, issues: QAIssue[]): void {
  const glyphHashes = new Map<string, string[]>();

  for (const [hex, glyph] of Object.entries(project.glyphs)) {
    const hash = computeGlyphHash(glyph);
    if (!glyphHashes.has(hash)) glyphHashes.set(hash, []);
    glyphHashes.get(hash)!.push(hex);
  }

  const duplicates = Array.from(glyphHashes.entries()).filter(([, hexes]) => hexes.length > 1);
  if (duplicates.length > 0) {
    const details = duplicates
      .map(([, hexes]) => hexes.map((h) => `${h} (${project.glyphs[h]?.name || '?'})`).join(' = '))
      .join('; ');
    issues.push({
      severity: 'info',
      category: 'Duplicate Glyphs',
      message: `Found ${duplicates.length} groups of identical glyphs`,
      details,
    });
  }
}

function checkKerningCoverage(project: GlyphrProjectData, issues: QAIssue[]): void {
  const kernCount = Object.keys(project.kerning).length;
  if (kernCount === 0 && Object.keys(project.glyphs).length > 50) {
    issues.push({
      severity: 'info',
      category: 'Kerning',
      message: 'No kerning pairs defined',
      details: 'Consider adding kerning for improved text spacing.',
    });
  }
}

function checkProjectSettings(project: GlyphrProjectData, issues: QAIssue[]): void {
  const ps = project.projectsettings;

  if (!ps.name || ps.name === 'My Font') {
    issues.push({
      severity: 'info',
      category: 'Project Settings',
      message: 'Font name is still default ("My Font")',
    });
  }

  if (ps.upm !== 1000 && ps.upm !== 2048) {
    issues.push({
      severity: 'info',
      category: 'Project Settings',
      message: `Unusual UPM value: ${ps.upm} (common values: 1000, 2048)`,
    });
  }

  if (!project.metadata.copyright) {
    issues.push({
      severity: 'warning',
      category: 'Project Settings',
      message: 'No copyright information set',
    });
  }

  if (!project.metadata.designer) {
    issues.push({
      severity: 'info',
      category: 'Project Settings',
      message: 'No designer name set',
    });
  }
}

function checkZeroWidthPaths(project: GlyphrProjectData, issues: QAIssue[]): void {
  let count = 0;

  for (const [hex, glyph] of Object.entries(project.glyphs)) {
    for (const shape of glyph.shapes) {
      if (isComponentInstance(shape)) continue;
      const s = shape as ShapeData;
      if (!s.path || s.path.pathpoints.length === 0) continue;

      const m = s.path.pathpoints.reduce(
        (acc, pp) => ({
          xmin: Math.min(acc.xmin, pp.P.x),
          xmax: Math.max(acc.xmax, pp.P.x),
        }),
        { xmin: Infinity, xmax: -Infinity },
      );

      if (m.xmax - m.xmin < 1) count++;
    }
  }

  if (count > 0) {
    issues.push({
      severity: 'warning',
      category: 'Zero-Width Paths',
      message: `${count} paths have near-zero width`,
      details: 'These paths may be invisible or cause rendering issues.',
    });
  }
}

function checkWindingIssues(project: GlyphrProjectData, issues: QAIssue[]): void {
  let clockwiseCount = 0;
  let counterClockwiseCount = 0;

  for (const [hex, glyph] of Object.entries(project.glyphs)) {
    for (const shape of glyph.shapes) {
      if (isComponentInstance(shape)) continue;
      const s = shape as ShapeData;
      if (!s.path || s.path.pathpoints.length < 3) continue;

      // Calculate signed area (positive = counter-clockwise)
      let signedArea = 0;
      const pps = s.path.pathpoints;
      for (let i = 0; i < pps.length; i++) {
        const j = (i + 1) % pps.length;
        signedArea += pps[i].P.x * pps[j].P.y;
        signedArea -= pps[j].P.x * pps[i].P.y;
      }
      signedArea /= 2;

      if (signedArea > 0) counterClockwiseCount++;
      else clockwiseCount++;
    }
  }

  if (clockwiseCount > 0 && counterClockwiseCount > 0) {
    issues.push({
      severity: 'info',
      category: 'Winding Direction',
      message: `Mixed winding: ${clockwiseCount} clockwise, ${counterClockwiseCount} counter-clockwise paths`,
      details: 'Consistent winding is important for proper rendering.',
    });
  }
}

function checkExtremeCoordinates(project: GlyphrProjectData, issues: QAIssue[]): void {
  const limit = project.projectsettings.upm * 2;
  let count = 0;

  for (const [hex, glyph] of Object.entries(project.glyphs)) {
    for (const shape of glyph.shapes) {
      if (isComponentInstance(shape)) continue;
      const s = shape as ShapeData;
      if (!s.path) continue;

      for (const pp of s.path.pathpoints) {
        if (Math.abs(pp.P.x) > limit || Math.abs(pp.P.y) > limit) {
          count++;
        }
      }
    }
  }

  if (count > 0) {
    issues.push({
      severity: 'warning',
      category: 'Extreme Coordinates',
      message: `${count} coordinates exceed ${limit} units (2x UPM)`,
      details: 'Coordinates outside the expected range may cause rendering issues.',
    });
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function isComponentInstance(shape: any): boolean {
  return shape.link !== undefined || shape.objtype === 'componentinstance';
}

function isWhitespaceGlyph(hex: string): boolean {
  const code = parseInt(hex, 16);
  return code === 0x0020 || code === 0x00A0 || code === 0x2002 || code === 0x2003 || code === 0x2009;
}

function isInteger(n: number): boolean {
  return Math.abs(n - Math.round(n)) < 0.001;
}

function computeGlyphHash(glyph: GlyphData): string {
  // Simple hash based on path point positions
  const parts: string[] = [];
  for (const shape of glyph.shapes) {
    if (isComponentInstance(shape)) {
      parts.push(`CI:${(shape as any).link}`);
      continue;
    }
    const s = shape as ShapeData;
    if (!s.path) continue;
    for (const pp of s.path.pathpoints) {
      parts.push(`${Math.round(pp.P.x)},${Math.round(pp.P.y)}`);
    }
  }
  return parts.join('|');
}

function hexToChar(hex: string): string {
  try {
    const code = parseInt(hex, 16);
    return String.fromCodePoint(code);
  } catch {
    return '';
  }
}
