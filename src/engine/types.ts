// ---------------------------------------------------------------------------
// Font Studio – Core data‑model types
// ---------------------------------------------------------------------------

export interface CoordData {
  x: number;
  y: number;
  xlock: boolean;
  ylock: boolean;
}

export interface PathPointData {
  P: CoordData;
  H1: CoordData;
  H2: CoordData;
  Q?: CoordData;
  type: 'corner' | 'flat' | 'symmetric';
  useh1: boolean;
  useh2: boolean;
  parentpath?: PathData;
}

export interface PathData {
  pathpoints: PathPointData[];
  winding: number;
  maxes: Maxes;
}

export interface ShapeData {
  name: string;
  path: PathData;
  visible: boolean;
  xlock: boolean;
  ylock: boolean;
  wlock: boolean;
  hlock: boolean;
  ratiolock: boolean;
}

export interface ComponentInstanceData {
  link: string;
  name: string;
  translatex: number;
  translatey: number;
  scalew: number;
  scaleh: number;
  flipew: boolean;
  flipns: boolean;
  reversewinding: boolean;
  rotation: number;
  rotatefirst: boolean;
  visible: boolean;
  xlock: boolean;
  ylock: boolean;
  wlock: boolean;
  hlock: boolean;
  ratiolock: boolean;
}

export interface GlyphData {
  hex: string;
  name: string;
  glyphhtml: string;
  isautowide: boolean;
  glyphwidth: number;
  leftsidebearing: number | false;
  rightsidebearing: number | false;
  ratiolock: boolean;
  shapes: (ShapeData | ComponentInstanceData)[];
  usedin: string[];
  contextglyphs: string;
}

export interface GuideData {
  type: 'vertical' | 'horizontal';
  name: string;
  location: number;
  color: string;
  visible: boolean;
  showname: boolean;
  editable: boolean;
}

export interface HKernData {
  leftgroup: string[];
  rightgroup: string[];
  value: number;
}

export interface Maxes {
  xmin: number;
  xmax: number;
  ymin: number;
  ymax: number;
}

export interface ProjectSettings {
  name: string;
  namehtml: string;
  upm: number;
  ascender: number;
  capheight: number;
  xheight: number;
  descender: number;
  overshoot: number;
  linegap: number;
  vlinegap: number;
  alttextaxis: boolean;
  guidelines: GuideData[];
  guidepersistence: Record<string, boolean>;
  defaultlsb: number;
  defaultrsb: number;
  compsmart: boolean;
  logocase: boolean;
  logomove: boolean;
  printmetrics: boolean;
  printmetricsy: number;
  stemweight: number;
  selectsort: 'alpha' | 'unicode';
  direction: 'ltr' | 'rtl' | 'ttb';
  colorTXBG: string;
  colorFILL: string;
  colorSTROKE: string;
  colorTXFG: string;
  colorBTNS: string;
  colorBTNH: string;
  colorBTNA: string;
  colorSel1: string;
  colorSel2: string;
  colorGly1: string;
  colorGly2: string;
  colorGly3: string;
  colorGly4: string;
  colorGly5: string;
  colorGly6: string;
  colorGly7: string;
  colorGly8: string;
  colorIGLY: string;
  colors: string[];
  session: {
    history: Record<string, unknown>[];
    historyPointer: number;
    currentGlyph: string;
    tool: UITools;
    view: UIView;
    selectesShape: number;
    selectedPoints: { point: number; handle: string }[];
    selectedShape: number;
    guide: { edit: boolean; selectedGuide: number; selectedGuideKp: string };
    popup: string;
    eventHandlers?: unknown;
  };
}

export interface ProjectMetadata {
  designer: string;
  designerurl: string;
  foundry: string;
  foundryurl: string;
  license: string;
  licenseurl: string;
  version: string;
  description: string;
  copyright: string;
  trademark: string;
  category: string;
  subcategory: string;
  created: string;
  modified: string;
}

export interface GlyphrProjectData {
  projectsettings: ProjectSettings;
  metadata: ProjectMetadata;
  glyphs: Record<string, GlyphData>;
  ligatures: Record<string, GlyphData>;
  kerning: Record<string, HKernData>;
  components: Record<string, GlyphData>;
}

export type UITools =
  | 'pen'
  | 'shaperesize'
  | 'rotate'
  | 'addpathpoint'
  | 'pathedit'
  | 'slice';

export interface UIView {
  dx: number;
  dy: number;
  dz: number;
}
