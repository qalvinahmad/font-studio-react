import { create } from 'zustand';

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------
interface EditorState {
  isDrawing: boolean;
  isDragging: boolean;
  isResizing: boolean;
  isRotating: boolean;
  dragStart: { x: number; y: number } | null;
  mousePosition: { x: number; y: number };
  canvasWidth: number;
  canvasHeight: number;
  contextGlyphs: string;

  setDrawing: (d: boolean) => void;
  setDragging: (d: boolean) => void;
  setResizing: (d: boolean) => void;
  setRotating: (d: boolean) => void;
  setDragStart: (pos: { x: number; y: number }) => void;
  clearDragStart: () => void;
  setMousePosition: (pos: { x: number; y: number }) => void;
  setCanvasSize: (w: number, h: number) => void;
  setContextGlyphs: (str: string) => void;
}

export const useEditorStore = create<EditorState>((set) => ({
  isDrawing: false,
  isDragging: false,
  isResizing: false,
  isRotating: false,
  dragStart: null,
  mousePosition: { x: 0, y: 0 },
  canvasWidth: 800,
  canvasHeight: 600,
  contextGlyphs: '',

  setDrawing: (d) => set({ isDrawing: d }),
  setDragging: (d) => set({ isDragging: d }),
  setResizing: (d) => set({ isResizing: d }),
  setRotating: (d) => set({ isRotating: d }),
  setDragStart: (pos) => set({ dragStart: pos }),
  clearDragStart: () => set({ dragStart: null }),
  setMousePosition: (pos) => set({ mousePosition: pos }),
  setCanvasSize: (w, h) => set({ canvasWidth: w, canvasHeight: h }),
  setContextGlyphs: (str) => set({ contextGlyphs: str }),
}));
