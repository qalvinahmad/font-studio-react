import { useCallback, useRef } from 'react';
import type { RefObject } from 'react';
import { useProjectStore } from '../../../stores/project-store';
import { useUIStore } from '../../../stores/ui-store';
import { Shape } from '../../../engine/shape';
import { PathPoint } from '../../../engine/pathpoint';
import { Coord } from '../../../engine/coord';

interface CanvasMouseHandlers {
  onMouseDown: (e: React.MouseEvent<HTMLCanvasElement>) => void;
  onMouseMove: (e: React.MouseEvent<HTMLCanvasElement>) => void;
  onMouseUp: (e: React.MouseEvent<HTMLCanvasElement>) => void;
  onWheel: (e: React.WheelEvent<HTMLCanvasElement>) => void;
}

export function useMouseEvents(
  _canvasRef: RefObject<HTMLCanvasElement | null>,
): CanvasMouseHandlers {
  const dragStart = useRef<{ x: number; y: number; button: number } | null>(null);
  const lastMouse = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const screenToCanvas = useCallback(
    (sx: number, sy: number): { x: number; y: number } => {
      const { view } = useUIStore.getState();
      return {
        x: (sx - view.dx) / view.dz,
        y: (sy - view.dy) / view.dz,
      };
    },
    [],
  );

  const snapToGrid = useCallback(
    (x: number, y: number): { x: number; y: number } => {
      const { project } = useProjectStore.getState();
      const ps = project.projectsettings;
      if (!ps.snaptogrid) return { x, y };

      const divisions = ps.griddivisions || 10;
      const upm = ps.upm || 1000;
      const step = upm / divisions;
      const snapDist = ps.snapdistance || 10;

      const snappedX = Math.round(x / step) * step;
      const snappedY = Math.round(y / step) * step;

      if (Math.abs(x - snappedX) < snapDist / useUIStore.getState().view.dz) x = snappedX;
      if (Math.abs(y - snappedY) < snapDist / useUIStore.getState().view.dz) y = snappedY;

      return { x, y };
    },
    [],
  );

  const handlePenToolDown = useCallback(
    (canvasX: number, canvasY: number) => {
      const { selectedGlyphID, project } = useProjectStore.getState();
      const glyph = project.glyphs[selectedGlyphID]
        || project.ligatures[selectedGlyphID]
        || project.components[selectedGlyphID];
      if (!glyph) return;

      const snapped = snapToGrid(canvasX, canvasY);

      if (glyph.shapes.length === 0) {
        const newShape = new Shape({});
        newShape.name = 'Shape 1';
        newShape.path.addPathPoint(
          new PathPoint({
            P: new Coord({ x: snapped.x, y: snapped.y }),
            H1: new Coord({ x: snapped.x - 50, y: snapped.y }),
            H2: new Coord({ x: snapped.x + 50, y: snapped.y }),
            type: 'corner',
            useh1: true,
            useh2: true,
          }),
        );
        glyph.shapes.push(newShape);
        glyph.changed();
        useProjectStore.getState().pushHistory('Add path point');
        return;
      }

      let lastShape = glyph.shapes[glyph.shapes.length - 1] as Shape;
      if ((lastShape as any).objtype !== 'shape') {
        lastShape = new Shape({});
        lastShape.name = `Shape ${glyph.shapes.length + 1}`;
        glyph.shapes.push(lastShape);
      }

      lastShape.path.addPathPoint(
        new PathPoint({
          P: new Coord({ x: snapped.x, y: snapped.y }),
          H1: new Coord({ x: snapped.x - 50, y: snapped.y }),
          H2: new Coord({ x: snapped.x + 50, y: snapped.y }),
          type: 'corner',
          useh1: true,
          useh2: true,
        }),
      );
      glyph.changed();
      useProjectStore.getState().pushHistory('Add path point');
    },
    [snapToGrid],
  );

  const handleShapeResizeDown = useCallback(
    (canvasX: number, canvasY: number) => {
      const { selectedGlyphID, project } = useProjectStore.getState();
      const { setSelectedShapes, setSelectedPoints } = useUIStore.getState();
      const glyph = project.glyphs[selectedGlyphID]
        || project.ligatures[selectedGlyphID]
        || project.components[selectedGlyphID];
      if (!glyph) return;

      setSelectedPoints([]);

      for (let i = glyph.shapes.length - 1; i >= 0; i--) {
        const shape = glyph.shapes[i];
        if ((shape as any).objtype === 'shape' && (shape as Shape).isHere(canvasX, canvasY)) {
          setSelectedShapes([i]);
          return;
        }
      }

      setSelectedShapes([]);
    },
    [],
  );

  const handlePathEditDown = useCallback(
    (canvasX: number, canvasY: number) => {
      const { selectedGlyphID, project } = useProjectStore.getState();
      const { setSelectedShapes, setSelectedPoints } = useUIStore.getState();
      const glyph = project.glyphs[selectedGlyphID]
        || project.ligatures[selectedGlyphID]
        || project.components[selectedGlyphID];
      if (!glyph) return;

      setSelectedShapes([]);

      for (const shape of glyph.shapes) {
        if ((shape as any).objtype !== 'shape') continue;
        const s = shape as Shape;
        const result = s.isOverControlPoint(canvasX, canvasY);
        if (result) {
          const pointIndex = s.path.pathpoints.indexOf((result as any).point);
          if (pointIndex >= 0) {
            setSelectedPoints([{ point: pointIndex, handle: (result as any).type }]);
          }
          return;
        }
      }

      setSelectedPoints([]);
    },
    [],
  );

  const handleAddPathPointDown = useCallback(
    (canvasX: number, canvasY: number) => {
      const { selectedGlyphID, project, pushHistory } = useProjectStore.getState();
      const glyph = project.glyphs[selectedGlyphID]
        || project.ligatures[selectedGlyphID]
        || project.components[selectedGlyphID];
      if (!glyph) return;

      for (const shape of glyph.shapes) {
        if ((shape as any).objtype !== 'shape') continue;
        const s = shape as Shape;
        if (!s.path || !s.path.pathpoints) continue;

        const closest = s.path.getClosestPointOnCurve(
          { x: canvasX, y: canvasY, xlock: false, ylock: false },
        );
        if (closest && closest.distance < 20) {
          s.path.insertPathPoint(closest.split, closest.point);
          glyph.changed();
          pushHistory('Add path point');
          return;
        }
      }
    },
    [],
  );

  const handleRotateDown = useCallback(
    (canvasX: number, canvasY: number) => {
      const { selectedGlyphID, project } = useProjectStore.getState();
      const { setSelectedShapes } = useUIStore.getState();
      const glyph = project.glyphs[selectedGlyphID]
        || project.ligatures[selectedGlyphID]
        || project.components[selectedGlyphID];
      if (!glyph) return;

      for (let i = glyph.shapes.length - 1; i >= 0; i--) {
        const shape = glyph.shapes[i];
        if ((shape as any).objtype === 'shape' && (shape as Shape).isHere(canvasX, canvasY)) {
          setSelectedShapes([i]);
          return;
        }
      }

      setSelectedShapes([]);
    },
    [],
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const rect = (e.target as HTMLCanvasElement).getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const { x: canvasX, y: canvasY } = screenToCanvas(sx, sy);

      const { selectedTool, isSpaceDown } = useUIStore.getState();

      if (e.button === 1 || isSpaceDown) {
        useUIStore.getState().setIsPanning(true);
        dragStart.current = { x: e.clientX, y: e.clientY, button: e.button };
        return;
      }

      if (e.button !== 0) return;

      dragStart.current = { x: e.clientX, y: e.clientY, button: 0 };
      lastMouse.current = { x: canvasX, y: canvasY };

      switch (selectedTool) {
        case 'pen':
          handlePenToolDown(canvasX, canvasY);
          break;
        case 'shaperesize':
          handleShapeResizeDown(canvasX, canvasY);
          break;
        case 'pathedit':
          handlePathEditDown(canvasX, canvasY);
          break;
        case 'addpathpoint':
          handleAddPathPointDown(canvasX, canvasY);
          break;
        case 'rotate':
          handleRotateDown(canvasX, canvasY);
          break;
      }
    },
    [
      screenToCanvas,
      handlePenToolDown,
      handleShapeResizeDown,
      handlePathEditDown,
      handleAddPathPointDown,
      handleRotateDown,
    ],
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const rect = (e.target as HTMLCanvasElement).getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const { x: canvasX, y: canvasY } = screenToCanvas(sx, sy);

      const { isPanning, view, setView, selectedTool } = useUIStore.getState();

      if (isPanning && dragStart.current) {
        const dx = e.clientX - dragStart.current.x;
        const dy = e.clientY - dragStart.current.y;
        dragStart.current = { x: e.clientX, y: e.clientY, button: dragStart.current.button };
        setView({ dx: view.dx + dx, dy: view.dy + dy });
        return;
      }

      if (!dragStart.current || dragStart.current.button !== 0) return;

      const { selectedGlyphID, project } = useProjectStore.getState();
      const { selectedShapes, selectedPoints } = useUIStore.getState();
      const glyph = project.glyphs[selectedGlyphID]
        || project.ligatures[selectedGlyphID]
        || project.components[selectedGlyphID];
      if (!glyph) return;

      const dx = canvasX - lastMouse.current.x;
      const dy = canvasY - lastMouse.current.y;

      if (selectedTool === 'shaperesize' && selectedShapes.length > 0) {
        for (const si of selectedShapes) {
          const shape = glyph.shapes[si] as Shape;
          if ((shape as any).objtype === 'shape') {
            shape.updateShapePosition(dx, dy);
          }
        }
        glyph.changed();
      }

      if (selectedTool === 'pathedit' && selectedPoints.length > 0) {
        for (const sp of selectedPoints) {
          for (const shape of glyph.shapes) {
            if ((shape as any).objtype !== 'shape') continue;
            const s = shape as Shape;
            if (sp.point >= 0 && sp.point < s.path.pathpoints.length) {
              const pp = s.path.pathpoints[sp.point];
              if (sp.handle === 'P') {
                pp.updatePathPointPosition('P', dx, dy);
              } else if (sp.handle === 'H1') {
                pp.updatePathPointPosition('H1', dx, dy, false, undefined, true);
              } else if (sp.handle === 'H2') {
                pp.updatePathPointPosition('H2', dx, dy, false, undefined, true);
              }
            }
          }
        }
        glyph.changed();
      }

      if (selectedTool === 'pen' && e.buttons === 1 && selectedShapes.length > 0) {
        const lastShape = glyph.shapes[selectedShapes[selectedShapes.length - 1]] as Shape;
        if (
          (lastShape as any).objtype === 'shape' &&
          lastShape.path.pathpoints.length > 0
        ) {
          const lastPP = lastShape.path.pathpoints[lastShape.path.pathpoints.length - 1];
          lastPP.H2.x = canvasX;
          lastPP.H2.y = canvasY;
          lastShape.path.changed();
          glyph.changed();
        }
      }

      if (selectedTool === 'rotate' && selectedShapes.length > 0 && dragStart.current) {
        for (const si of selectedShapes) {
          const shape = glyph.shapes[si] as Shape;
          if ((shape as any).objtype !== 'shape') continue;
          const center = shape.getCenter();
          const prevAngle = Math.atan2(lastMouse.current.y - center.y, lastMouse.current.x - center.x);
          const currAngle = Math.atan2(canvasY - center.y, canvasX - center.x);
          const delta = currAngle - prevAngle;
          if (Math.abs(delta) > 0.001) {
            shape.rotate(delta, center);
          }
        }
        glyph.changed();
      }

      lastMouse.current = { x: canvasX, y: canvasY };
    },
    [screenToCanvas],
  );

  const handleMouseUp = useCallback(
    (_e: React.MouseEvent<HTMLCanvasElement>) => {
      const { isPanning } = useUIStore.getState();
      if (isPanning) {
        useUIStore.getState().setIsPanning(false);
      }

      if (dragStart.current) {
        const { selectedGlyphID, project } = useProjectStore.getState();
        const glyph = project.glyphs[selectedGlyphID]
          || project.ligatures[selectedGlyphID]
          || project.components[selectedGlyphID];
        if (glyph && dragStart.current.button === 0) {
          useProjectStore.getState().pushHistory('Move');
        }
      }

      dragStart.current = null;
    },
    [],
  );

  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLCanvasElement>) => {
      e.preventDefault();
      const { view, setView, zoomIn, zoomOut } = useUIStore.getState();

      if (e.ctrlKey || e.metaKey) {
        if (e.deltaY < 0) zoomIn();
        else zoomOut();
        return;
      }

      setView({
        dx: view.dx - e.deltaX,
        dy: view.dy - e.deltaY,
      });
    },
    [],
  );

  return {
    onMouseDown: handleMouseDown,
    onMouseMove: handleMouseMove,
    onMouseUp: handleMouseUp,
    onWheel: handleWheel,
  };
}
