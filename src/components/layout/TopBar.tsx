import { useUIStore } from '../../stores/ui-store';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { cn } from '../../lib/utils';
import {
  MousePointer2,
  Pen,
  RotateCw,
  Plus,
  Square,
  Circle,
  Grid3X3,
  Paintbrush,
  Eye,
  Ruler,
  ZoomIn,
  ZoomOut,
  Maximize,
  Keyboard,
} from 'lucide-react';

const tools = [
  { id: 'shaperesize' as const, icon: MousePointer2, label: 'Select (V)' },
  { id: 'pen' as const, icon: Pen, label: 'Pen (P)' },
  { id: 'rotate' as const, icon: RotateCw, label: 'Rotate (R)' },
  { id: 'addpathpoint' as const, icon: Plus, label: 'Add Point (A)' },
  { id: 'pathedit' as const, icon: Square, label: 'Path Edit (I)' },
];

export function TopBar() {
  const selectedTool = useUIStore((s) => s.selectedTool);
  const setTool = useUIStore((s) => s.setTool);
  const showGrid = useUIStore((s) => s.showGrid);
  const showFill = useUIStore((s) => s.showFill);
  const showOutline = useUIStore((s) => s.showOutline);
  const showMetrics = useUIStore((s) => s.showMetrics);
  const toggleGrid = useUIStore((s) => s.toggleGrid);
  const toggleFill = useUIStore((s) => s.toggleFill);
  const toggleOutline = useUIStore((s) => s.toggleOutline);
  const toggleMetrics = useUIStore((s) => s.toggleMetrics);
  const zoomIn = useUIStore((s) => s.zoomIn);
  const zoomOut = useUIStore((s) => s.zoomOut);
  const zoomToFit = useUIStore((s) => s.zoomToFit);
  const zoom = useUIStore((s) => s.zoom);

  return (
    <div className="flex h-10 items-center gap-1 border-b bg-muted/50 px-3">
      {/* Tools */}
      <div className="flex items-center gap-0.5">
        {tools.map((tool) => (
          <Button
            key={tool.id}
            variant={selectedTool === tool.id ? 'default' : 'ghost'}
            size="icon"
            className="h-8 w-8"
            onClick={() => setTool(tool.id)}
            title={tool.label}
          >
            <tool.icon className="h-4 w-4" />
          </Button>
        ))}
      </div>

      <div className="mx-2 h-5 w-px bg-border" />

      {/* Toggles */}
      <div className="flex items-center gap-0.5">
        <Button
          variant={showGrid ? 'default' : 'ghost'}
          size="icon"
          className="h-8 w-8"
          onClick={toggleGrid}
          title="Grid (G)"
        >
          <Grid3X3 className="h-4 w-4" />
        </Button>
        <Button
          variant={showFill ? 'default' : 'ghost'}
          size="icon"
          className="h-8 w-8"
          onClick={toggleFill}
          title="Fill (F)"
        >
          <Paintbrush className="h-4 w-4" />
        </Button>
        <Button
          variant={showOutline ? 'default' : 'ghost'}
          size="icon"
          className="h-8 w-8"
          onClick={toggleOutline}
          title="Outline (O)"
        >
          <Eye className="h-4 w-4" />
        </Button>
        <Button
          variant={showMetrics ? 'default' : 'ghost'}
          size="icon"
          className="h-8 w-8"
          onClick={toggleMetrics}
          title="Metrics"
        >
          <Ruler className="h-4 w-4" />
        </Button>
      </div>

      <div className="mx-2 h-5 w-px bg-border" />

      {/* Zoom */}
      <div className="flex items-center gap-0.5">
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={zoomOut} title="Zoom Out">
          <ZoomOut className="h-4 w-4" />
        </Button>
        <span className="min-w-[3rem] text-center text-xs text-muted-foreground">
          {Math.round(zoom * 100)}%
        </span>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={zoomIn} title="Zoom In">
          <ZoomIn className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={zoomToFit} title="Zoom to Fit">
          <Maximize className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex-1" />

      {/* Keyboard Tips */}
      <Button variant="ghost" size="icon" className="h-8 w-8" title="Keyboard Shortcuts">
        <Keyboard className="h-4 w-4" />
      </Button>
    </div>
  );
}
