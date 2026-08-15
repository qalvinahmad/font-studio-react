import { create } from 'zustand';
import type {
  GlyphrProjectData,
  ProjectSettings,
  ProjectMetadata,
  HKernData,
} from '../engine/types';

// ---------------------------------------------------------------------------
// Default helpers
// ---------------------------------------------------------------------------
function defaultProjectSettings(): ProjectSettings {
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
  };
}

function defaultMetadata(): ProjectMetadata {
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

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------
interface ProjectState {
  project: GlyphrProjectData | null;
  isSaved: boolean;

  setProject: (project: GlyphrProjectData) => void;
  newProject: () => void;
  getProject: () => GlyphrProjectData | null;
  updateProjectSettings: (settings: Partial<ProjectSettings>) => void;
  updateMetadata: (metadata: Partial<ProjectMetadata>) => void;
  setGlyph: (id: string, glyph: GlyphData) => void;
  deleteGlyph: (id: string) => void;
  getGlyph: (id: string) => GlyphData | undefined;
  setComponent: (id: string, component: GlyphData) => void;
  setLigature: (id: string, ligature: GlyphData) => void;
  setKernPair: (id: string, kern: HKernData) => void;
  deleteKernPair: (id: string) => void;
  markSaved: () => void;
  markUnsaved: () => void;
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  project: null,
  isSaved: true,

  setProject: (project) => set({ project, isSaved: true }),

  newProject: () =>
    set({
      project: {
        projectsettings: defaultProjectSettings(),
        metadata: defaultMetadata(),
        glyphs: {},
        ligatures: {},
        components: {},
        kerning: {},
      },
      isSaved: true,
    }),

  getProject: () => get().project,

  updateProjectSettings: (settings) =>
    set((state) => {
      if (!state.project) return state;
      return {
        project: {
          ...state.project,
          projectsettings: { ...state.project.projectsettings, ...settings },
        },
        isSaved: false,
      };
    }),

  updateMetadata: (metadata) =>
    set((state) => {
      if (!state.project) return state;
      return {
        project: {
          ...state.project,
          metadata: { ...state.project.metadata, ...metadata },
        },
        isSaved: false,
      };
    }),

  setGlyph: (id, glyph) =>
    set((state) => {
      if (!state.project) return state;
      return {
        project: {
          ...state.project,
          glyphs: { ...state.project.glyphs, [id]: glyph },
        },
        isSaved: false,
      };
    }),

  deleteGlyph: (id) =>
    set((state) => {
      if (!state.project) return state;
      const { [id]: _, ...rest } = state.project.glyphs;
      return {
        project: { ...state.project, glyphs: rest },
        isSaved: false,
      };
    }),

  getGlyph: (id) => {
    const p = get().project;
    if (!p) return undefined;
    return p.glyphs[id] ?? p.ligatures[id] ?? p.components[id];
  },

  setComponent: (id, component) =>
    set((state) => {
      if (!state.project) return state;
      return {
        project: {
          ...state.project,
          components: { ...state.project.components, [id]: component },
        },
        isSaved: false,
      };
    }),

  setLigature: (id, ligature) =>
    set((state) => {
      if (!state.project) return state;
      return {
        project: {
          ...state.project,
          ligatures: { ...state.project.ligatures, [id]: ligature },
        },
        isSaved: false,
      };
    }),

  setKernPair: (id, kern) =>
    set((state) => {
      if (!state.project) return state;
      return {
        project: {
          ...state.project,
          kerning: { ...state.project.kerning, [id]: kern },
        },
        isSaved: false,
      };
    }),

  deleteKernPair: (id) =>
    set((state) => {
      if (!state.project) return state;
      const { [id]: _, ...rest } = state.project.kerning;
      return {
        project: { ...state.project, kerning: rest },
        isSaved: false,
      };
    }),

  markSaved: () => set({ isSaved: true }),

  markUnsaved: () => set({ isSaved: false }),
}));
