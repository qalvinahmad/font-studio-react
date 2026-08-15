import { create } from 'zustand';
import type { UITools } from '../engine/types';

export type PageID = string;

export interface SelectedPoint {
  shapeIndex: number;
  pointIndex: number;
  handle: '' | 'H1' | 'H2';
}

export interface UIView {
  dx: number;
  dy: number;
  dz: number;
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------
interface UIState {
  currentPage: string;
  selectedTool: UITools;
  selectedGlyphID: string;
  selectedShape: number;
  selectedPoint: number;
  selectedHandle: '' | 'H1' | 'H2';
  selectedShapes: number[];
  selectedPoints: SelectedPoint[];
  selectedKern: string;
  showOutline: boolean;
  showFill: boolean;
  showMetrics: boolean;
  showGrid: boolean;
  zoom: number;
  panX: number;
  panY: number;
  view: UIView;
  dialogOpen: boolean;
  dialogContent: React.ReactNode | null;
  toastMessage: string;
  toastVisible: boolean;
  toastVariant: 'default' | 'success' | 'destructive';
  panelVisible: boolean;
  darkMode: boolean;
  isSpaceDown: boolean;
  isPanning: boolean;
  clipboardShapes: unknown[];
  clipboardPoints: SelectedPoint[];

  setCurrentPage: (page: string) => void;
  setSelectedTool: (tool: UITools) => void;
  setTool: (tool: UITools) => void;
  setSelectedGlyph: (id: string) => void;
  setSelectedShape: (index: number) => void;
  setSelectedPoint: (index: number) => void;
  setSelectedHandle: (handle: '' | 'H1' | 'H2') => void;
  setSelectedShapes: (indices: number[]) => void;
  setSelectedPoints: (points: SelectedPoint[]) => void;
  setSelectedKern: (id: string) => void;
  toggleOutline: () => void;
  toggleFill: () => void;
  toggleMetrics: () => void;
  toggleGrid: () => void;
  setZoom: (z: number) => void;
  setPan: (x: number, y: number) => void;
  setView: (view: UIView) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  zoomToFit: () => void;
  openDialog: (content: React.ReactNode) => void;
  closeDialog: () => void;
  showToast: (message: string, variant?: 'default' | 'success' | 'destructive', duration?: number) => void;
  togglePanel: () => void;
  toggleDarkMode: () => void;
  setIsSpaceDown: (down: boolean) => void;
  setIsPanning: (panning: boolean) => void;
  setClipboardShapes: (shapes: unknown[]) => void;
  setClipboardPoints: (points: SelectedPoint[]) => void;
}

let toastTimer: ReturnType<typeof setTimeout> | null = null;

export const useUIStore = create<UIState>((set) => ({
  currentPage: 'openproject',
  selectedTool: 'shaperesize',
  selectedGlyphID: '0x0041',
  selectedShape: -1,
  selectedPoint: -1,
  selectedHandle: '',
  selectedShapes: [],
  selectedPoints: [],
  selectedKern: '',
  showOutline: true,
  showFill: true,
  showMetrics: true,
  showGrid: true,
  zoom: 1,
  panX: 0,
  panY: 0,
  view: { dx: 0, dy: 0, dz: 1 },
  dialogOpen: false,
  dialogContent: null,
  toastMessage: '',
  toastVisible: false,
  toastVariant: 'default',
  panelVisible: true,
  darkMode: false,
  isSpaceDown: false,
  isPanning: false,
  clipboardShapes: [],
  clipboardPoints: [],

  setCurrentPage: (page) => set({ currentPage: page }),

  setSelectedTool: (tool) => set({ selectedTool: tool }),
  setTool: (tool) => set({ selectedTool: tool }),

  setSelectedGlyph: (id) =>
    set({ selectedGlyphID: id, selectedShape: -1, selectedPoint: -1, selectedHandle: '', selectedShapes: [], selectedPoints: [] }),

  setSelectedShape: (index) => set({ selectedShape: index, selectedPoint: -1, selectedHandle: '' }),

  setSelectedPoint: (index) => set({ selectedPoint: index }),

  setSelectedHandle: (handle) => set({ selectedHandle: handle }),

  setSelectedShapes: (indices) => set({ selectedShapes: indices }),

  setSelectedPoints: (points) => set({ selectedPoints: points }),

  setSelectedKern: (id) => set({ selectedKern: id }),

  toggleOutline: () => set((s) => ({ showOutline: !s.showOutline })),

  toggleFill: () => set((s) => ({ showFill: !s.showFill })),

  toggleMetrics: () => set((s) => ({ showMetrics: !s.showMetrics })),

  toggleGrid: () => set((s) => ({ showGrid: !s.showGrid })),

  setZoom: (z) => set({ zoom: Math.max(0.05, Math.min(z, 160)) }),

  setPan: (x, y) => set({ panX: x, panY: y }),

  setView: (view) => set({ view }),

  zoomIn: () => set((s) => ({ zoom: Math.min(s.zoom * 1.25, 160) })),

  zoomOut: () => set((s) => ({ zoom: Math.max(s.zoom / 1.25, 0.05) })),

  zoomToFit: () => set({ zoom: 1, panX: 0, panY: 0, view: { dx: 0, dy: 0, dz: 1 } }),

  openDialog: (content) => set({ dialogOpen: true, dialogContent: content }),

  closeDialog: () => set({ dialogOpen: false, dialogContent: null }),

  showToast: (message, variant = 'default', duration = 3000) => {
    if (toastTimer) clearTimeout(toastTimer);
    set({ toastMessage: message, toastVisible: true, toastVariant: variant });
    toastTimer = setTimeout(() => {
      set({ toastVisible: false, toastMessage: '' });
      toastTimer = null;
    }, duration);
  },

  togglePanel: () => set((s) => ({ panelVisible: !s.panelVisible })),

  toggleDarkMode: () => set((s) => ({ darkMode: !s.darkMode })),

  setIsSpaceDown: (down) => set({ isSpaceDown: down }),

  setIsPanning: (panning) => set({ isPanning: panning }),

  setClipboardShapes: (shapes) => set({ clipboardShapes: shapes }),

  setClipboardPoints: (points) => set({ clipboardPoints: points }),
}));
