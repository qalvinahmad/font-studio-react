// ---------------------------------------------------------------------------
// Font Studio – Glyphr Studio project file importer
// ---------------------------------------------------------------------------

import type { GlyphrProjectData, ProjectSettings, ProjectMetadata } from '../types';

/**
 * Import a .glyphr (JSON) project file.
 *
 * Handles version migration from older Glyphr Studio formats, validates
 * required fields, and returns a complete GlyphrProjectData object.
 */
export function importGlyphrProject(fileContent: string): GlyphrProjectData {
  let raw: Record<string, any>;

  try {
    raw = JSON.parse(fileContent);
  } catch {
    throw new Error('Invalid JSON: could not parse project file.');
  }

  migrateVersion(raw);

  const projectsettings = sanitizeProjectSettings(raw.projectsettings || raw.projectsettings);
  const metadata = sanitizeMetadata(raw.metadata || {});
  const glyphs = sanitizeGlyphCollection(raw.glyphs || {});
  const ligatures = sanitizeGlyphCollection(raw.ligatures || {});
  const components = sanitizeGlyphCollection(raw.components || {});
  const kerning = sanitizeKerning(raw.kerning || {});

  return {
    projectsettings,
    metadata,
    glyphs,
    ligatures,
    kerning,
    components,
  };
}

// ---------------------------------------------------------------------------
// Version migration
// ---------------------------------------------------------------------------

function migrateVersion(raw: Record<string, any>): void {
  const ps = raw.projectsettings || raw.ProjectSettings;
  if (!ps) return;

  // Normalize old key casing
  if (raw.ProjectSettings && !raw.projectsettings) {
    raw.projectsettings = raw.ProjectSettings;
    delete raw.ProjectSettings;
  }

  const ver = ps.versionnum || ps.version || 0;

  // Pre-1.0 → 1.0
  if (ver < 100) {
    migratePreV1(ps);
  }

  // 1.x → 2.0
  if (ver < 200 && ver >= 100) {
    migrateV1toV2(ps, raw);
  }

  // Ensure version markers
  ps.version = '2.0';
  ps.versionnum = 200;
}

function migratePreV1(ps: Record<string, any>): void {
  // Old format used different key names
  if (ps.fontname && !ps.name) ps.name = ps.fontname;
  if (ps.EmSize && !ps.upm) ps.upm = ps.EmSize;
  if (ps.ascender_height && !ps.ascender) ps.ascender = ps.ascender_height;
  if (ps.descender_depth && !ps.descender) ps.descender = -Math.abs(ps.descender_depth);
}

function migrateV1toV2(ps: Record<string, any>, raw: Record<string, any>): void {
  // Some v1 fields were renamed
  if (ps.ascent !== undefined && ps.ascender === undefined) {
    ps.ascender = ps.ascent;
  }
  if (ps.descent !== undefined && ps.descender === undefined) {
    ps.descender = ps.descent;
  }

  // Move old glyph ranges
  if (ps.glyphrange && typeof ps.glyphrange === 'object') {
    // Already structured, just ensure custom array exists
    if (!Array.isArray(ps.glyphrange.custom)) {
      ps.glyphrange.custom = [];
    }
  }

  // Migrate old session format
  if (!ps.session) {
    ps.session = {
      history: [],
      historyPointer: 0,
      currentGlyph: '0x0041',
      tool: 'shaperesize',
      view: { dx: 0, dy: 0, dz: 1 },
      selectesShape: 0,
      selectedPoints: [],
      selectedShape: 0,
      guide: { edit: false, selectedGuide: 0, selectedGuideKp: '' },
      popup: '',
    };
  }
}

// ---------------------------------------------------------------------------
// Sanitization
// ---------------------------------------------------------------------------

function sanitizeProjectSettings(ps: Record<string, any>): ProjectSettings {
  return {
    name: ps.name || 'My Font',
    namehtml: ps.namehtml || '',
    upm: numOrDefault(ps.upm, 1000),
    ascender: numOrDefault(ps.ascender, 700),
    capheight: numOrDefault(ps.capheight, 675),
    xheight: numOrDefault(ps.xheight, 400),
    descender: numOrDefault(ps.descender, -300),
    overshoot: numOrDefault(ps.overshoot, 10),
    linegap: numOrDefault(ps.linegap, 250),
    vlinegap: numOrDefault(ps.vlinegap, 0),
    alttextaxis: !!ps.alttextaxis,
    guidelines: Array.isArray(ps.guidelines) ? ps.guidelines : [],
    guidepersistence: ps.guidepersistence || {},
    defaultlsb: numOrDefault(ps.defaultlsb, 20),
    defaultrsb: numOrDefault(ps.defaultrsb, 20),
    compsmart: ps.compsmart !== false,
    logocase: !!ps.logocase,
    logomove: !!ps.logomove,
    printmetrics: !!ps.printmetrics,
    printmetricsy: numOrDefault(ps.printmetricsy, 0),
    stemweight: numOrDefault(ps.stemweight, 0),
    selectsort: ps.selectsort === 'unicode' ? 'unicode' : 'alpha',
    direction: ['ltr', 'rtl', 'ttb'].includes(ps.direction) ? ps.direction : 'ltr',
    colorTXBG: ps.colorTXBG || 'rgb(255,255,255)',
    colorFILL: ps.colorFILL || 'rgb(0,0,0)',
    colorSTROKE: ps.colorSTROKE || 'rgb(0,0,0)',
    colorTXFG: ps.colorTXFG || 'rgb(0,0,0)',
    colorBTNS: ps.colorBTNS || 'rgb(0,170,225)',
    colorBTNH: ps.colorBTNH || 'rgb(0,200,255)',
    colorBTNA: ps.colorBTNA || 'rgb(0,100,150)',
    colorSel1: ps.colorSel1 || 'rgb(0,170,225)',
    colorSel2: ps.colorSel2 || 'rgb(255,140,0)',
    colorGly1: ps.colorGly1 || 'rgb(200,200,200)',
    colorGly2: ps.colorGly2 || 'rgb(150,150,150)',
    colorGly3: ps.colorGly3 || 'rgb(100,100,100)',
    colorGly4: ps.colorGly4 || 'rgb(200,200,200)',
    colorGly5: ps.colorGly5 || 'rgb(150,150,150)',
    colorGly6: ps.colorGly6 || 'rgb(100,100,100)',
    colorGly7: ps.colorGly7 || 'rgb(200,200,200)',
    colorGly8: ps.colorGly8 || 'rgb(150,150,150)',
    colorIGLY: ps.colorIGLY || 'rgb(255,255,255)',
    colors: Array.isArray(ps.colors) ? ps.colors : [],
    session: sanitizeSession(ps.session),
    // Extended fields kept for compatibility
    version: ps.version || '2.0',
    versionnum: ps.versionnum || 200,
    initialversionnum: ps.initialversionnum || 200,
    projectid: ps.projectid || '',
    italicangle: numOrDefault(ps.italicangle, 0),
    griddivisions: numOrDefault(ps.griddivisions, 10),
    glyphrange: ps.glyphrange || {
      basiclatin: true,
      latinsupplement: false,
      latinextendeda: false,
      latinextendedb: false,
      custom: [],
      filternoncharpoints: true,
    },
    pointsize: numOrDefault(ps.pointsize, 7),
    spinnervaluechange: numOrDefault(ps.spinnervaluechange, 1),
    renderpointssnappedtogrid: ps.renderpointssnappedtogrid !== false,
    roundotfvalues: ps.roundotfvalues !== false,
    combleshapesonexport: !!ps.combleshapesonexport,
    maxcombleshapesonexport: numOrDefault(ps.maxcombleshapesonexport, 30),
    svgprecision: numOrDefault(ps.svgprecision, 3),
    showkeyboardtipsicon: ps.showkeyboardtipsicon !== false,
    stoppagenavigation: ps.stoppagenavigation !== false,
    formatsavefile: ps.formatsavefile !== false,
    showoutline: !!ps.showoutline,
    showfill: ps.showfill !== false,
    guides: ps.guides || {},
    snaptogrid: !!ps.snaptogrid,
    snaptoguides: !!ps.snaptoguides,
    snapdistance: numOrDefault(ps.snapdistance, 10),
    showcontextglyphguides: ps.showcontextglyphguides !== false,
    markglyphchooserglyphs: !!ps.markglyphchooserglyphs,
    marknonintegerpoints: !!ps.marknonintegerpoints,
    markoverlappingpointsdistance: numOrDefault(ps.markoverlappingpointsdistance, -1),
  } as ProjectSettings;
}

function sanitizeSession(session: Record<string, any> | undefined): ProjectSettings['session'] {
  if (!session) {
    return {
      history: [],
      historyPointer: 0,
      currentGlyph: '0x0041',
      tool: 'shaperesize',
      view: { dx: 0, dy: 0, dz: 1 },
      selectesShape: 0,
      selectedPoints: [],
      selectedShape: 0,
      guide: { edit: false, selectedGuide: 0, selectedGuideKp: '' },
      popup: '',
    };
  }
  return {
    history: Array.isArray(session.history) ? session.history : [],
    historyPointer: numOrDefault(session.historyPointer, 0),
    currentGlyph: session.currentGlyph || '0x0041',
    tool: session.tool || 'shaperesize',
    view: session.view || { dx: 0, dy: 0, dz: 1 },
    selectesShape: numOrDefault(session.selectesShape, 0),
    selectedPoints: Array.isArray(session.selectedPoints) ? session.selectedPoints : [],
    selectedShape: numOrDefault(session.selectedShape, 0),
    guide: session.guide || { edit: false, selectedGuide: 0, selectedGuideKp: '' },
    popup: session.popup || '',
  };
}

function sanitizeMetadata(md: Record<string, any>): import('../types').ProjectMetadata {
  return {
    designer: md.designer || '',
    designerurl: md.designerurl || '',
    foundry: md.foundry || '',
    foundryurl: md.foundryurl || '',
    license: md.license || '',
    licenseurl: md.licenseurl || '',
    version: md.version || '',
    description: md.description || '',
    copyright: md.copyright || '',
    trademark: md.trademark || '',
    category: md.category || '',
    subcategory: md.subcategory || '',
    created: md.created || '',
    modified: md.modified || '',
  };
}

function sanitizeGlyphCollection(
  glyphs: Record<string, any>,
): Record<string, import('../types').GlyphData> {
  const result: Record<string, import('../types').GlyphData> = {};

  for (const [id, rawGlyph] of Object.entries(glyphs)) {
    if (!rawGlyph || typeof rawGlyph !== 'object') continue;
    const g = rawGlyph as Record<string, any>;

    result[id] = {
      hex: g.hex || id,
      name: g.name || '',
      glyphhtml: g.glyphhtml || '',
      isautowide: g.isautowide !== false,
      glyphwidth: numOrDefault(g.glyphwidth, 0),
      leftsidebearing: g.leftsidebearing === false ? false : numOrDefault(g.leftsidebearing, 0),
      rightsidebearing: g.rightsidebearing === false ? false : numOrDefault(g.rightsidebearing, 0),
      ratiolock: !!g.ratiolock,
      shapes: sanitizeShapes(g.shapes || []),
      usedin: Array.isArray(g.usedin) ? g.usedin : [],
      contextglyphs: g.contextglyphs || '',
    };
  }

  return result;
}

function sanitizeShapes(shapes: any[]): import('../types').ShapeData[] {
  const result: import('../types').ShapeData[] = [];

  for (const raw of shapes) {
    if (!raw || typeof raw !== 'object') continue;

    // Component instance
    if (raw.link !== undefined || raw.objtype === 'componentinstance') {
      result.push({
        link: raw.link || '',
        name: raw.name || 'Component Instance',
        translatex: numOrDefault(raw.translatex, 0),
        translatey: numOrDefault(raw.translatey, 0),
        scalew: numOrDefault(raw.scalew, 0),
        scaleh: numOrDefault(raw.scaleh, 0),
        flipew: !!raw.flipew,
        flipns: !!raw.flipns,
        reversewinding: !!raw.reversewinding,
        rotation: numOrDefault(raw.rotation, 0),
        rotatefirst: !!raw.rotatefirst,
        visible: raw.visible !== false,
        xlock: !!raw.xlock,
        ylock: !!raw.ylock,
        wlock: !!raw.wlock,
        hlock: !!raw.hlock,
        ratiolock: !!raw.ratiolock,
      } as any);
      continue;
    }

    // Regular shape
    result.push({
      name: raw.name || 'Shape',
      path: sanitizePath(raw.path),
      visible: raw.visible !== false,
      xlock: !!raw.xlock,
      ylock: !!raw.ylock,
      wlock: !!raw.wlock,
      hlock: !!raw.hlock,
      ratiolock: !!raw.ratiolock,
    });
  }

  return result;
}

function sanitizePath(path: any): import('../types').PathData {
  if (!path) return { pathpoints: [], winding: 0, maxes: { xmin: 0, xmax: 0, ymin: 0, ymax: 0 } };

  const pathpoints = Array.isArray(path.pathpoints)
    ? path.pathpoints.map(sanitizePathPoint)
    : [];

  return {
    pathpoints,
    winding: numOrDefault(path.winding, 0),
    maxes: path.maxes || { xmin: 0, xmax: 0, ymin: 0, ymax: 0 },
  };
}

function sanitizePathPoint(pp: any): import('../types').PathPointData {
  if (!pp) {
    return {
      P: { x: 0, y: 0, xlock: false, ylock: false },
      H1: { x: 0, y: 0, xlock: false, ylock: false },
      H2: { x: 0, y: 0, xlock: false, ylock: false },
      type: 'corner',
      useh1: false,
      useh2: false,
    };
  }

  return {
    P: sanitizeCoord(pp.P),
    H1: sanitizeCoord(pp.H1),
    H2: sanitizeCoord(pp.H2),
    Q: pp.Q ? sanitizeCoord(pp.Q) : undefined,
    type: ['corner', 'flat', 'symmetric'].includes(pp.type) ? pp.type : 'corner',
    useh1: pp.useh1 !== false,
    useh2: pp.useh2 !== false,
  };
}

function sanitizeCoord(c: any): import('../types').CoordData {
  if (!c || typeof c !== 'object') {
    return { x: 0, y: 0, xlock: false, ylock: false };
  }
  return {
    x: numOrDefault(c.x, 0),
    y: numOrDefault(c.y, 0),
    xlock: !!c.xlock,
    ylock: !!c.ylock,
  };
}

function sanitizeKerning(
  kerning: Record<string, any>,
): Record<string, import('../types').HKernData> {
  const result: Record<string, import('../types').HKernData> = {};

  for (const [id, raw] of Object.entries(kerning)) {
    if (!raw || typeof raw !== 'object') continue;
    result[id] = {
      leftgroup: Array.isArray(raw.leftgroup) ? raw.leftgroup : [],
      rightgroup: Array.isArray(raw.rightgroup) ? raw.rightgroup : [],
      value: numOrDefault(raw.value, 0),
    };
  }

  return result;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function numOrDefault(val: unknown, fallback: number): number {
  if (typeof val === 'number' && !isNaN(val)) return val;
  if (typeof val === 'string') {
    const n = parseFloat(val);
    if (!isNaN(n)) return n;
  }
  return fallback;
}
