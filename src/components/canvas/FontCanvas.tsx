import { useRef, useEffect, useCallback } from 'react';
import { useProjectStore } from '../../stores/project-store';
import { useUIStore } from '../../stores/ui-store';
import { useCanvasRenderer } from './hooks/useCanvasRenderer';
import { useMouseEvents } from './hooks/useMouseEvents';
import { useKeyboardEvents } from './hooks/useKeyboardEvents';
import { cn } from '../../lib/utils';

interface FontCanvasProps {
  className?: string;
}

export function FontCanvas({ className }: FontCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const view = useUIStore((s) => s.view);
  const showGrid = useUIStore((s) => s.showGrid);
  const showFill = useUIStore((s) => s.showFill);
  const showOutline = useUIStore((s) => s.showOutline);
  const showMetrics = useUIStore((s) => s.showMetrics);
  const selectedShapes = useUIStore((s) => s.selectedShapes);
  const selectedPoints = useUIStore((s) => s.selectedPoints);
  const selectedTool = useUIStore((s) => s.selectedTool);

  const selectedGlyphID = useProjectStore((s) => s.selectedGlyphID);
  const project = useProjectStore((s) => s.project);

  const mouseHandlers = useMouseEvents(canvasRef);

  useKeyboardEvents();

  const render = useCanvasRenderer(canvasRef, {
    view,
    showGrid,
    showFill,
    showOutline,
    showMetricsLines: showMetrics,
    selectedShapes,
    selectedPoints,
    selectedTool,
    selectedGlyphID,
    project,
  });

  const handleResize = useCallback(() => {
    if (!containerRef.current || !canvasRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const w = rect.width;
    const h = rect.height;

    canvasRef.current.width = w * dpr;
    canvasRef.current.height = h * dpr;
    canvasRef.current.style.width = `${w}px`;
    canvasRef.current.style.height = `${h}px`;

    const ctx = canvasRef.current.getContext('2d');
    if (ctx) ctx.scale(dpr, dpr);

    render();
  }, [render]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver(() => handleResize());
    observer.observe(container);
    handleResize();

    return () => observer.disconnect();
  }, [handleResize]);

  useEffect(() => {
    render();
  }, [
    render,
    view,
    showGrid,
    showFill,
    showOutline,
    showMetrics,
    selectedShapes,
    selectedPoints,
    selectedGlyphID,
  ]);

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative flex-1 overflow-hidden bg-white',
        selectedTool === 'pen' && 'cursor-crosshair',
        selectedTool === 'rotate' && 'cursor-grab',
        selectedTool === 'pathedit' && 'cursor-default',
        selectedTool === 'shaperesize' && 'cursor-default',
        selectedTool === 'addpathpoint' && 'cursor-crosshair',
        className,
      )}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0"
        onMouseDown={mouseHandlers.onMouseDown}
        onMouseMove={mouseHandlers.onMouseMove}
        onMouseUp={mouseHandlers.onMouseUp}
        onMouseLeave={mouseHandlers.onMouseUp}
        onWheel={mouseHandlers.onWheel}
        onContextMenu={(e) => e.preventDefault()}
      />
    </div>
  );
}
