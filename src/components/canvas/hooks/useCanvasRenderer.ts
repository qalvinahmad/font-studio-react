import { useCallback, useRef } from 'react';
import type { RefObject } from 'react';
import type { UIView, UITools } from '../../../engine/types';
import type { Glyph } from '../../../engine/glyph';
import type { Shape } from '../../../engine/shape';
import type { GlyphrProject } from '../../../engine/project';
import type { SelectedPoint } from '../../../stores/ui-store';

interface CanvasRendererOptions {
  view: UIView;
  showGrid: boolean;
  showFill: boolean;
  showOutline: boolean;
  showMetricsLines: boolean;
  selectedShapes: number[];
  selectedPoints: SelectedPoint[];
  selectedTool: UITools;
  selectedGlyphID: string;
  project: GlyphrProject;
}

export function useCanvasRenderer(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  options: CanvasRendererOptions,
) {
  const rafRef = useRef<number>(0);

  const drawGrid = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number, view: UIView) => {
      const ps = options.project.projectsettings;
      const divisions = ps.griddivisions || 10;
      const upm = ps.upm || 1000;
      const gridStep = upm / divisions;

      ctx.strokeStyle = `rgba(200, 200, 200, ${1 - ((ps.colors as any)?.gridtransparency ?? 100) / 100})`;
      ctx.lineWidth = 0.5;

      const startX = Math.floor(-view.dx / view.dz / gridStep) * gridStep;
      const endX = Math.ceil((w - view.dx) / view.dz / gridStep) * gridStep;
      const startY = Math.floor(-view.dy / view.dz / gridStep) * gridStep;
      const endY = Math.ceil((h - view.dy) / view.dz / gridStep) * gridStep;

      ctx.beginPath();
      for (let x = startX; x <= endX; x += gridStep) {
        const sx = x * view.dz + view.dx;
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, h);
      }
      for (let y = startY; y <= endY; y += gridStep) {
        const sy = y * view.dz + view.dy;
        ctx.moveTo(0, sy);
        ctx.lineTo(w, sy);
      }
      ctx.stroke();
    },
    [options.project],
  );

  const drawGuides = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number, view: UIView) => {
      const ps = options.project.projectsettings;

      const systemGuides = [
        { name: 'Ascender', location: ps.ascender, color: 'rgb(204,81,0)' },
        { name: 'Cap Height', location: ps.capheight, color: 'rgb(204,81,0)' },
        { name: 'x-Height', location: ps.xheight, color: 'rgb(204,81,0)' },
        { name: 'Baseline', location: 0, color: 'rgb(0,170,225)' },
        { name: 'Descender', location: ps.descender, color: 'rgb(204,81,0)' },
      ];

      for (const guide of systemGuides) {
        const y = guide.location * view.dz + view.dy;
        if (y < 0 || y > h) continue;

        ctx.strokeStyle = guide.color;
        ctx.globalAlpha = (ps.colors as any)?.systemguidetransparency
          ? (ps.colors as any).systemguidetransparency / 100
          : 0.75;
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;

        ctx.fillStyle = guide.color;
        ctx.font = '10px Inter, system-ui, sans-serif';
        ctx.fillText(guide.name, 4, y - 4);
      }

      if (ps.guidelines && Array.isArray(ps.guidelines)) {
        for (const guide of ps.guidelines) {
          if (!guide.visible) continue;
          if (guide.type === 'horizontal') {
            const y = guide.location * view.dz + view.dy;
            if (y < 0 || y > h) continue;
            ctx.strokeStyle = guide.color;
            ctx.globalAlpha = ((ps.colors as any)?.customguidetransparency ?? 50) / 100;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(w, y);
            ctx.stroke();
            ctx.globalAlpha = 1;
          } else {
            const x = guide.location * view.dz + view.dx;
            if (x < 0 || x > w) continue;
            ctx.strokeStyle = guide.color;
            ctx.globalAlpha = ((ps.colors as any)?.customguidetransparency ?? 50) / 100;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, h);
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
        }
      }
    },
    [options.project],
  );

  const drawShapePath = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      shape: Shape,
      view: UIView,
      fillColor: string,
      strokeColor: string,
      showFill: boolean,
      showOutline: boolean,
    ) => {
      const path = shape.path;
      if (!path.pathpoints || path.pathpoints.length < 2) return;

      ctx.beginPath();
      ctx.moveTo(
        path.pathpoints[0].P.x * view.dz + view.dx,
        path.pathpoints[0].P.y * view.dz + view.dy,
      );

      for (let i = 0; i < path.pathpoints.length; i++) {
        const pp = path.pathpoints[i];
        const np = path.pathpoints[(i + 1) % path.pathpoints.length];

        ctx.bezierCurveTo(
          pp.H2.x * view.dz + view.dx,
          pp.H2.y * view.dz + view.dy,
          np.H1.x * view.dz + view.dx,
          np.H1.y * view.dz + view.dy,
          np.P.x * view.dz + view.dx,
          np.P.y * view.dz + view.dy,
        );
      }

      ctx.closePath();

      if (showFill) {
        ctx.fillStyle = fillColor;
        ctx.fill('nonzero');
      }
      if (showOutline) {
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    },
    [],
  );

  const drawControlPoints = useCallback(
    (ctx: CanvasRenderingContext2D, glyph: Glyph, view: UIView, selectedShapes: number[]) => {
      for (let si = 0; si < glyph.shapes.length; si++) {
        const shape = glyph.shapes[si];
        if ((shape as any).objtype !== 'shape') continue;

        const isSelected = selectedShapes.includes(si);
        const s = shape as Shape;
        if (!s.path || !s.path.pathpoints) continue;

        for (let pi = 0; pi < s.path.pathpoints.length; pi++) {
          const pp = s.path.pathpoints[pi];
          pp.drawPoint(ctx, view, isSelected);
          if (isSelected) {
            pp.drawHandles(ctx, view, true);
          }
        }
      }
    },
    [],
  );

  const drawSelectionIndicators = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      glyph: Glyph,
      view: UIView,
      selectedShapes: number[],
    ) => {
      for (const si of selectedShapes) {
        const shape = glyph.shapes[si];
        if (!shape || (shape as any).objtype !== 'shape') continue;
        const s = shape as Shape;
        const maxes = s.getMaxes();

        const x = maxes.xmin * view.dz + view.dx;
        const y = maxes.ymin * view.dz + view.dy;
        const w = (maxes.xmax - maxes.xmin) * view.dz;
        const h = (maxes.ymax - maxes.ymin) * view.dz;

        ctx.strokeStyle = '#4A90D9';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(x, y, w, h);
        ctx.setLineDash([]);

        const handleSize = 6;
        const corners = [
          { x: maxes.xmin, y: maxes.ymin },
          { x: maxes.xmax, y: maxes.ymin },
          { x: maxes.xmax, y: maxes.ymax },
          { x: maxes.xmin, y: maxes.ymax },
        ];
        ctx.fillStyle = '#4A90D9';
        for (const c of corners) {
          const cx = c.x * view.dz + view.dx;
          const cy = c.y * view.dz + view.dy;
          ctx.fillRect(cx - handleSize / 2, cy - handleSize / 2, handleSize, handleSize);
        }
      }
    },
    [],
  );

  const drawMetricsLines = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number, view: UIView) => {
      const ps = options.project.projectsettings;
      const lines = [
        { name: 'Ascender', y: ps.ascender, color: 'rgb(180,180,180)' },
        { name: 'Cap Height', y: ps.capheight, color: 'rgb(180,180,180)' },
        { name: 'x-Height', y: ps.xheight, color: 'rgb(180,180,180)' },
        { name: 'Baseline', y: 0, color: 'rgb(100,100,100)' },
        { name: 'Descender', y: ps.descender, color: 'rgb(180,180,180)' },
      ];

      for (const line of lines) {
        const sy = line.y * view.dz + view.dy;
        if (sy < 0 || sy > h) continue;

        ctx.strokeStyle = line.color;
        ctx.lineWidth = line.name === 'Baseline' ? 1.5 : 0.75;
        ctx.setLineDash(line.name === 'Baseline' ? [] : [2, 3]);
        ctx.beginPath();
        ctx.moveTo(0, sy);
        ctx.lineTo(w, sy);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = line.color;
        ctx.font = '9px Inter, system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(line.name, w - 6, sy - 3);
        ctx.textAlign = 'left';
      }

      const advWidth = 500;
      const awX = advWidth * view.dz + view.dx;
      ctx.strokeStyle = 'rgb(220,100,100)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(awX, 0);
      ctx.lineTo(awX, h);
      ctx.stroke();
      ctx.setLineDash([]);
    },
    [options.project],
  );

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = canvas.width / dpr;
    const h = canvas.height / dpr;

    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      ctx.clearRect(0, 0, w, h);

      if (options.showGrid) {
        drawGrid(ctx, w, h, options.view);
      }

      drawGuides(ctx, w, h, options.view);

      if (options.showMetricsLines) {
        drawMetricsLines(ctx, w, h, options.view);
      }

      const glyph = options.project.glyphs[options.selectedGlyphID]
        || options.project.ligatures[options.selectedGlyphID]
        || options.project.components[options.selectedGlyphID];

      if (glyph) {
        const fillColor = (options.project.projectsettings.colors as any)?.glyphfill || 'rgb(0,0,0)';
        const strokeColor = (options.project.projectsettings.colors as any)?.glyphoutline || 'rgb(0,0,0)';

        for (const shape of glyph.shapes) {
          if ((shape as any).objtype === 'shape' && shape.visible) {
            drawShapePath(
              ctx,
              shape as Shape,
              options.view,
              fillColor,
              strokeColor,
              options.showFill,
              options.showOutline,
            );
          }
        }

        if (options.selectedTool === 'pathedit' || options.selectedTool === 'pen') {
          drawControlPoints(ctx, glyph, options.view, options.selectedShapes);
        }

        drawSelectionIndicators(ctx, glyph, options.view, options.selectedShapes);
      }
    });
  }, [
    canvasRef,
    options,
    drawGrid,
    drawGuides,
    drawMetricsLines,
    drawShapePath,
    drawControlPoints,
    drawSelectionIndicators,
  ]);

  return render;
}
