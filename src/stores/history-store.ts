import { create } from 'zustand';
import type { GlyphrProjectData } from '../engine/types';

// ---------------------------------------------------------------------------
// Deep clone helper – structuredClone with fallback
// ---------------------------------------------------------------------------
function clone<T>(obj: T): T {
  if (typeof structuredClone === 'function') return structuredClone(obj);
  return JSON.parse(JSON.stringify(obj));
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------
interface HistoryState {
  undoStack: GlyphrProjectData[];
  redoStack: GlyphrProjectData[];
  maxSize: number;

  pushState: (project: GlyphrProjectData) => void;
  undo: (current: GlyphrProjectData) => GlyphrProjectData | null;
  redo: (current: GlyphrProjectData) => GlyphrProjectData | null;
  canUndo: () => boolean;
  canRedo: () => boolean;
  clear: () => void;
}

export const useHistoryStore = create<HistoryState>((set, get) => ({
  undoStack: [],
  redoStack: [],
  maxSize: 50,

  pushState: (project) =>
    set((state) => {
      const snapshot = clone(project);
      const stack = [...state.undoStack, snapshot];
      if (stack.length > state.maxSize) stack.shift();
      return { undoStack: stack, redoStack: [] };
    }),

  undo: (current) => {
    const { undoStack, redoStack } = get();
    if (undoStack.length === 0) return null;

    const previous = undoStack[undoStack.length - 1];
    const nextUndo = undoStack.slice(0, -1);
    const nextRedo = [...redoStack, clone(current)];

    set({ undoStack: nextUndo, redoStack: nextRedo });
    return clone(previous);
  },

  redo: (current) => {
    const { undoStack, redoStack } = get();
    if (redoStack.length === 0) return null;

    const next = redoStack[redoStack.length - 1];
    const nextRedo = redoStack.slice(0, -1);
    const nextUndo = [...undoStack, clone(current)];

    set({ undoStack: nextUndo, redoStack: nextRedo });
    return clone(next);
  },

  canUndo: () => get().undoStack.length > 0,

  canRedo: () => get().redoStack.length > 0,

  clear: () => set({ undoStack: [], redoStack: [] }),
}));
