import { useEffect } from 'react';
import { useProjectStore } from '../../../stores/project-store';
import { useUIStore } from '../../../stores/ui-store';
import type { UITools } from '../../../engine/types';

const TOOL_SHORTCUTS: Record<string, UITools> = {
  p: 'pen',
  v: 'shaperesize',
  r: 'rotate',
  i: 'pathedit',
  a: 'addpathpoint',
};

export function useKeyboardEvents(): void {
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
        return;
      }

      const ctrl = e.ctrlKey || e.metaKey;
      const shift = e.shiftKey;

      if (e.key === ' ') {
        e.preventDefault();
        useUIStore.getState().setIsSpaceDown(true);
        return;
      }

      if (ctrl && e.key === 'z' && !shift) {
        e.preventDefault();
        useProjectStore.getState().undo();
        return;
      }

      if (ctrl && e.key === 'z' && shift) {
        e.preventDefault();
        useProjectStore.getState().redo();
        return;
      }

      if (ctrl && e.key === 'Z') {
        e.preventDefault();
        useProjectStore.getState().redo();
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        const { selectedGlyphID, project, pushHistory } = useProjectStore.getState();
        const { selectedShapes, selectedPoints, setSelectedShapes, setSelectedPoints } = useUIStore.getState();
        const glyph = project.glyphs[selectedGlyphID]
          || project.ligatures[selectedGlyphID]
          || project.components[selectedGlyphID];
        if (!glyph) return;

        if (selectedPoints.length > 0) {
          for (const shape of glyph.shapes) {
            if ((shape as any).objtype !== 'shape') continue;
            const s = shape as any;
            for (const sp of [...selectedPoints].sort((a, b) => b.point - a.point)) {
              if (sp.handle === 'P' && sp.point < s.path.pathpoints.length) {
                s.path.pathpoints.splice(sp.point, 1);
              }
            }
            s.path.changed();
          }
          setSelectedPoints([]);
          glyph.changed();
          pushHistory('Delete points');
        } else if (selectedShapes.length > 0) {
          for (const si of [...selectedShapes].sort((a, b) => b - a)) {
            if (si < glyph.shapes.length) {
              glyph.shapes.splice(si, 1);
            }
          }
          setSelectedShapes([]);
          glyph.changed();
          pushHistory('Delete shapes');
        }
        return;
      }

      if (ctrl && e.key === 'a') {
        e.preventDefault();
        const { selectedGlyphID, project } = useProjectStore.getState();
        const glyph = project.glyphs[selectedGlyphID]
          || project.ligatures[selectedGlyphID]
          || project.components[selectedGlyphID];
        if (glyph) {
          const all = glyph.shapes
            .map((_, i) => i)
            .filter((i) => (glyph.shapes[i] as any).objtype === 'shape');
          useUIStore.getState().setSelectedShapes(all);
        }
        return;
      }

      if (ctrl && e.key === 'c') {
        e.preventDefault();
        const { selectedGlyphID, project, setClipboard } = useProjectStore.getState();
        const { selectedShapes } = useUIStore.getState();
        const glyph = project.glyphs[selectedGlyphID]
          || project.ligatures[selectedGlyphID]
          || project.components[selectedGlyphID];
        if (glyph && selectedShapes.length > 0) {
          const tempGlyph = glyph.clone();
          tempGlyph.shapes = selectedShapes
            .filter((i) => i < glyph.shapes.length)
            .map((i) => (glyph.shapes[i] as any).clone());
          setClipboard(tempGlyph);
          useUIStore.getState().showToast('Copied', 'success');
        }
        return;
      }

      if (ctrl && e.key === 'v') {
        e.preventDefault();
        const { selectedGlyphID, project, clipboard, pushHistory } = useProjectStore.getState();
        if (!clipboard) return;
        const glyph = project.glyphs[selectedGlyphID]
          || project.ligatures[selectedGlyphID]
          || project.components[selectedGlyphID];
        if (!glyph) return;

        const newIndices: number[] = [];
        for (const shape of clipboard.shapes) {
          const idx = glyph.shapes.length;
          glyph.shapes.push((shape as any).clone());
          newIndices.push(idx);
        }
        glyph.changed();
        useUIStore.getState().setSelectedShapes(newIndices);
        pushHistory('Paste');
        useUIStore.getState().showToast('Pasted', 'success');
        return;
      }

      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        const nudge = shift ? 10 : 1;
        let dx = 0;
        let dy = 0;
        if (e.key === 'ArrowLeft') dx = -nudge;
        if (e.key === 'ArrowRight') dx = nudge;
        if (e.key === 'ArrowUp') dy = nudge;
        if (e.key === 'ArrowDown') dy = -nudge;

        const { selectedGlyphID, project, pushHistory } = useProjectStore.getState();
        const { selectedShapes, selectedPoints } = useUIStore.getState();
        const glyph = project.glyphs[selectedGlyphID]
          || project.ligatures[selectedGlyphID]
          || project.components[selectedGlyphID];
        if (!glyph) return;

        if (selectedPoints.length > 0) {
          for (const shape of glyph.shapes) {
            if ((shape as any).objtype !== 'shape') continue;
            const s = shape as any;
            for (const sp of selectedPoints) {
              if (sp.point < s.path.pathpoints.length) {
                const pp = s.path.pathpoints[sp.point];
                if (sp.handle === 'P') pp.updatePathPointPosition('P', dx, dy);
                else if (sp.handle === 'H1') pp.updatePathPointPosition('H1', dx, dy);
                else if (sp.handle === 'H2') pp.updatePathPointPosition('H2', dx, dy);
              }
            }
            s.path.changed();
          }
          glyph.changed();
          pushHistory('Nudge points');
        } else if (selectedShapes.length > 0) {
          for (const si of selectedShapes) {
            const shape = glyph.shapes[si] as any;
            if (shape.objtype === 'shape') {
              shape.updateShapePosition(dx, dy);
            }
          }
          glyph.changed();
          pushHistory('Nudge shapes');
        }
        return;
      }

      const toolKey = e.key.toLowerCase();
      if (!ctrl && !shift && TOOL_SHORTCUTS[toolKey]) {
        useUIStore.getState().setTool(TOOL_SHORTCUTS[toolKey]);
        return;
      }

      if (e.key === 'g' && !ctrl) {
        useUIStore.getState().toggleGrid();
        return;
      }

      if (e.key === 'f' && !ctrl) {
        useUIStore.getState().toggleFill();
        return;
      }

      if (e.key === 'o' && !ctrl) {
        useUIStore.getState().toggleOutline();
        return;
      }

      if (e.key === '=' || e.key === '+') {
        if (ctrl) {
          e.preventDefault();
          useUIStore.getState().zoomIn();
        }
        return;
      }

      if (e.key === '-') {
        if (ctrl) {
          e.preventDefault();
          useUIStore.getState().zoomOut();
        }
        return;
      }

      if (e.key === '0' && ctrl) {
        e.preventDefault();
        useUIStore.getState().zoomToFit();
        return;
      }
    }

    function handleKeyUp(e: KeyboardEvent) {
      if (e.key === ' ') {
        useUIStore.getState().setIsSpaceDown(false);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);
}
