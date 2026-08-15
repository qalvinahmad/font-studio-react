import { useUIStore } from '../../stores/ui-store';
import { useProjectStore } from '../../stores/project-store';
import { Button } from '../ui/button';
import { Checkbox } from '../ui/checkbox';
import { ScrollArea } from '../ui/scroll-area';
import { Shape } from '../../engine/shape';
import { ComponentInstance } from '../../engine/componentinstance';
import { cn } from '../../lib/utils';
import {
  Eye,
  EyeOff,
  Trash2,
  ChevronUp,
  ChevronDown,
  Plus,
  Square,
  Link,
} from 'lucide-react';

function isShape(s: unknown): s is Shape {
  return s instanceof Shape || (s as { objtype?: string })?.objtype === 'shape';
}

function isComponent(s: unknown): s is ComponentInstance {
  return (
    s instanceof ComponentInstance ||
    (s as { objtype?: string })?.objtype === 'componentinstance'
  );
}

export default function LayerPanel() {
  const selectedGlyphID = useUIStore((s) => s.selectedGlyphID);
  const selectedShape = useUIStore((s) => s.selectedShape);
  const setSelectedShape = useUIStore((s) => s.setSelectedShape);
  const project = useProjectStore((s) => s.project);
  const setGlyph = useProjectStore((s) => s.setGlyph);

  const glyph = project?.glyphs[selectedGlyphID];
  const shapes = glyph?.shapes ?? [];

  const moveShape = (fromIndex: number, direction: 'up' | 'down') => {
    if (!glyph) return;
    const toIndex = direction === 'up' ? fromIndex - 1 : fromIndex + 1;
    if (toIndex < 0 || toIndex >= shapes.length) return;

    const newShapes = [...shapes];
    const [moved] = newShapes.splice(fromIndex, 1);
    newShapes.splice(toIndex, 0, moved);

    setGlyph(selectedGlyphID, { ...glyph, shapes: newShapes });
    setSelectedShape(toIndex);
  };

  const toggleVisibility = (index: number) => {
    if (!glyph) return;
    const shape = shapes[index];
    if (!shape) return;

    const newShapes = [...shapes];
    newShapes[index] = { ...shape, visible: !shape.visible } as typeof shape;
    setGlyph(selectedGlyphID, { ...glyph, shapes: newShapes });
  };

  const deleteShape = (index: number) => {
    if (!glyph) return;
    const newShapes = shapes.filter((_, i) => i !== index);
    setGlyph(selectedGlyphID, { ...glyph, shapes: newShapes });
    if (selectedShape >= newShapes.length) {
      setSelectedShape(newShapes.length - 1);
    }
  };

  const addShape = () => {
    if (!glyph) return;
    const newShape = new Shape({
      name: `Shape ${shapes.length + 1}`,
      path: { pathpoints: [] },
      visible: true,
    });
    setGlyph(selectedGlyphID, {
      ...glyph,
      shapes: [...shapes, newShape],
    });
    setSelectedShape(shapes.length);
  };

  if (!glyph) {
    return (
      <div className="py-8 text-center text-sm text-muted-foreground">
        No glyph selected.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">
          {shapes.length} layer{shapes.length !== 1 ? 's' : ''}
        </span>
        <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={addShape}>
          <Plus className="h-3 w-3" />
          Add
        </Button>
      </div>

      <ScrollArea className="h-[350px]">
        <div className="flex flex-col gap-0.5">
          {shapes.length === 0 && (
            <div className="py-8 text-center text-xs text-muted-foreground">
              No shapes. Click "Add" to create one.
            </div>
          )}

          {shapes.map((shape, index) => {
            const selected = index === selectedShape;
            const name = shape.name || `Shape ${index + 1}`;
            const visible = shape.visible ?? true;

            return (
              <div
                key={`${selectedGlyphID}-${index}`}
                onClick={() => setSelectedShape(index)}
                className={cn(
                  'flex items-center gap-2 rounded-md px-2 py-1.5 cursor-pointer transition-colors',
                  selected
                    ? 'bg-primary/10 border border-primary/30'
                    : 'hover:bg-accent border border-transparent',
                )}
              >
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleVisibility(index);
                  }}
                  className="shrink-0 text-muted-foreground hover:text-foreground"
                >
                  {visible ? (
                    <Eye className="h-3.5 w-3.5" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5 text-muted-foreground/50" />
                  )}
                </button>

                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-secondary">
                  {isComponent(shape) ? (
                    <Link className="h-3 w-3 text-muted-foreground" />
                  ) : (
                    <Square className="h-3 w-3 text-muted-foreground" />
                  )}
                </div>

                <span className="flex-1 truncate text-xs font-medium">{name}</span>

                <div className="flex items-center gap-0.5">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      moveShape(index, 'up');
                    }}
                    disabled={index === 0}
                    className="p-0.5 text-muted-foreground hover:text-foreground disabled:opacity-30"
                  >
                    <ChevronUp className="h-3 w-3" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      moveShape(index, 'down');
                    }}
                    disabled={index === shapes.length - 1}
                    className="p-0.5 text-muted-foreground hover:text-foreground disabled:opacity-30"
                  >
                    <ChevronDown className="h-3 w-3" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteShape(index);
                    }}
                    className="p-0.5 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}
