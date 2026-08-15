// ---------------------------------------------------------------------------
// Font Studio – GlyphrProject class
// ---------------------------------------------------------------------------

import type {
  GlyphrProjectData,
  ProjectSettings,
  ProjectMetadata,
  HKernData,
} from './types';
import { Glyph } from './glyph';
import { HKern } from './hkern';

// ---------------------------------------------------------------------------
// Forward-declared globals
// ---------------------------------------------------------------------------
let _GP: GlyphrProject;
let _UI: any;

export function setProjectGlobals(gp: GlyphrProject, ui: any) {
  _GP = gp;
  _UI = ui;
}

// ---------------------------------------------------------------------------
// GlyphrProject class
// ---------------------------------------------------------------------------
export class GlyphrProject {
  projectsettings: ProjectSettings;
  metadata: ProjectMetadata;
  glyphs: Record<string, Glyph>;
  ligatures: Record<string, Glyph>;
  components: Record<string, Glyph>;
  kerning: Record<string, HKern>;

  constructor(data?: Partial<GlyphrProjectData>) {
    if (data?.projectsettings) {
      this.projectsettings = { ...GlyphrProject.defaultProjectSettings(), ...data.projectsettings };
    } else {
      this.projectsettings = GlyphrProject.defaultProjectSettings();
    }

    if (data?.metadata) {
      this.metadata = { ...GlyphrProject.defaultMetadata(), ...data.metadata };
    } else {
      this.metadata = GlyphrProject.defaultMetadata();
    }

    this.glyphs = {};
    this.ligatures = {};
    this.components = {};
    this.kerning = {};

    // Hydrate glyphs
    if (data?.glyphs) {
      for (const [id, glyphData] of Object.entries(data.glyphs)) {
        this.glyphs[id] = new Glyph(glyphData);
      }
    }

    // Hydrate ligatures
    if (data?.ligatures) {
      for (const [id, glyphData] of Object.entries(data.ligatures)) {
        this.ligatures[id] = new Glyph(glyphData);
      }
    }

    // Hydrate components
    if (data?.components) {
      for (const [id, glyphData] of Object.entries(data.components)) {
        this.components[id] = new Glyph(glyphData);
      }
    }

    // Hydrate kerning
    if (data?.kerning) {
      for (const [id, kernData] of Object.entries(data.kerning)) {
        this.kerning[id] = new HKern(kernData);
      }
    }
  }

  // -----------------------------------------------------------------------
  // Save
  // -----------------------------------------------------------------------
  saveGlyphrProjectFile(overwrite?: boolean): void {
    const savedata = this.cloneForSaveData();
    const jsonStr = this.projectsettings.formatsavefile
      ? JSON.stringify(savedata, null, 2)
      : JSON.stringify(savedata);

    const fname = `${this.projectsettings.name} - Font Studio Project - ${this.genDateStampSuffix()}.txt`;
    downloadFile(fname, jsonStr);
  }

  cloneForSaveData(): any {
    return cloneForSaveDataRec(this);
  }

  // -----------------------------------------------------------------------
  // ID generation
  // -----------------------------------------------------------------------
  genProjectID(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890';
    let re = 'g_';
    for (let i = 0; i < 10; i++) {
      re += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return re;
  }

  genDateStampSuffix(): string {
    const d = new Date();
    const yr = d.getFullYear();
    const mo = d.getMonth() + 1;
    const day = d.getDate();
    const hr = d.getHours();
    const min = (d.getMinutes() < 10 ? '0' : '') + d.getMinutes();
    const sec = (d.getSeconds() < 10 ? '0' : '') + d.getSeconds();
    return `${yr}.${mo}.${day}-${hr}.${min}.${sec}`;
  }

  // -----------------------------------------------------------------------
  // Range iteration
  // -----------------------------------------------------------------------
  glyphRangeIterator(fn: (hex: string) => void): void {
    const cr = this.projectsettings.glyphrange as any;
    if (!cr) return;

    if (cr.basiclatin) {
      const basiclatinorder = _UI?.basiclatinorder || getDefaultBasicLatinOrder();
      for (const hex of basiclatinorder) fn(hex);
    }

    if (cr.latinsupplement) {
      const range = _UI?.glyphrange?.latinsupplement || { begin: 0x0080, end: 0x00ff };
      for (let i = range.begin; i <= range.end; i++) fn(decToHex(i));
    }

    if (cr.latinextendeda) {
      const range = _UI?.glyphrange?.latinextendeda || { begin: 0x0100, end: 0x017f };
      for (let i = range.begin; i <= range.end; i++) fn(decToHex(i));
    }

    if (cr.latinextendedb) {
      const range = _UI?.glyphrange?.latinextendedb || { begin: 0x0180, end: 0x024f };
      for (let i = range.begin; i <= range.end; i++) fn(decToHex(i));
    }

    if (cr.custom?.length) {
      for (const customRange of cr.custom) {
        for (let i = customRange.begin; i < customRange.end; i++) {
          fn(decToHex(i));
        }
      }
    }
  }

  // -----------------------------------------------------------------------
  // Font metrics
  // -----------------------------------------------------------------------
  calcFontMaxes(): { numglyphs: number; maxglyph: number; maxes: { xmin: number; xmax: number; ymin: number; ymax: number } } {
    const fm = {
      numglyphs: 0,
      maxglyph: 0x20,
      maxes: { xmin: Infinity, xmax: -Infinity, ymin: Infinity, ymax: -Infinity },
    };

    this.glyphRangeIterator((hex) => {
      fm.numglyphs++;
      fm.maxglyph = Math.max(fm.maxglyph, parseInt(hex, 16));
      const cm = this.glyphs[hex];
      if (cm) {
        const m = cm.maxes;
        fm.maxes.xmax = Math.max(m.xmax, fm.maxes.xmax);
        fm.maxes.xmin = Math.min(m.xmin, fm.maxes.xmin);
        fm.maxes.ymax = Math.max(m.ymax, fm.maxes.ymax);
        fm.maxes.ymin = Math.min(m.ymin, fm.maxes.ymin);
      }
    });

    if (fm.maxes.xmin === Infinity) fm.maxes = { xmin: 0, xmax: 0, ymin: 0, ymax: 0 };
    return fm;
  }

  getLinkedGlyphMetrics(): {
    id: string;
    name: string;
    width: number;
    lsb: number;
    rsb: number;
  }[] {
    const re: {
      id: string;
      name: string;
      width: number;
      lsb: number;
      rsb: number;
    }[] = [];

    const getGlyphMetrics = (glyph: Glyph, id: string) => ({
      id,
      name: glyph.name as string,
      width: glyph.glyphwidth,
      lsb: glyph.getLSB(),
      rsb: glyph.getRSB(),
    });

    const addMetricsFromIDs = (idarr: string[]) => {
      for (const id of idarr) {
        const liobj = this.glyphs[id] || this.components[id] || this.ligatures[id];
        if (liobj) {
          re.push(getGlyphMetrics(liobj, id));
          if (liobj.usedin.length) addMetricsFromIDs(liobj.usedin);
        }
      }
    };

    for (const [gid, globj] of Object.entries(this.glyphs)) {
      if (globj.usedin.length) {
        re.push(getGlyphMetrics(globj, gid));
        addMetricsFromIDs(globj.usedin);
        re.push({ id: '---', name: '---', width: 0, lsb: 0, rsb: 0 });
      }
    }

    return re;
  }

  // -----------------------------------------------------------------------
  // Static defaults
  // -----------------------------------------------------------------------
  static defaultProjectSettings(): ProjectSettings {
    return {
      name: 'My Font',
      namehtml: '',
      upm: 1000,
      ascender: 700,
      capheight: 675,
      xheight: 400,
      descender: -300,
      overshoot: 10,
      linegap: 250,
      vlinegap: 0,
      alttextaxis: false,
      guidelines: [],
      guidepersistence: {},
      defaultlsb: 20,
      defaultrsb: 20,
      compsmart: true,
      logocase: false,
      logomove: false,
      printmetrics: false,
      printmetricsy: 0,
      stemweight: 0,
      selectsort: 'alpha',
      direction: 'ltr',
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
        tool: 'shaperesize',
        view: { dx: 0, dy: 0, dz: 1 },
        selectesShape: 0,
        selectedPoints: [],
        selectedShape: 0,
        guide: { edit: false, selectedGuide: 0, selectedGuideKp: '' },
        popup: '',
      },
      // Original-style fields (kept for compatibility with original project format)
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
        custom: [],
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
      colors: {
        glyphfill: 'rgb(0,0,0)',
        glyphoutline: 'rgb(0,0,0)',
        gridtransparency: 100,
        systemguidetransparency: 75,
        customguidetransparency: 50,
        contextglyphtransparency: 40,
        guide_dark: 'rgb(204,81,0)',
        guide_med: 'rgb(255,132,51)',
        guide_light: 'rgb(255,193,153)',
      },
    } as any;
  }

  static defaultMetadata(): ProjectMetadata {
    return {
      designer: '',
      designerurl: '',
      foundry: '',
      foundryurl: '',
      license: '',
      licenseurl: '',
      version: '',
      description: '',
      copyright: '',
      trademark: '',
      category: '',
      subcategory: '',
      created: '',
      modified: '',
    };
  }
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------
function cloneForSaveDataRec(obj: any): any {
  if (obj instanceof Array) return obj.map(cloneForSaveDataRec);
  if (obj && typeof obj === 'object') {
    const newObj: any = {};
    for (const key of Object.keys(obj)) {
      if (key !== 'parentpath' && key !== 'cache') {
        newObj[key] = cloneForSaveDataRec(obj[key]);
      }
    }
    return newObj;
  }
  return obj;
}

function saveFile(fname: string, data: string): void {
  const blob = new Blob([data], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fname;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function decToHex(dec: number): string {
  return '0x' + dec.toString(16).toUpperCase().padStart(4, '0');
}

function getDefaultBasicLatinOrder(): string[] {
  const order: string[] = [];
  // Space (0x0020) through Tilde (0x007E)
  for (let i = 0x0020; i <= 0x007e; i++) {
    order.push(decToHex(i));
  }
  return order;
}
