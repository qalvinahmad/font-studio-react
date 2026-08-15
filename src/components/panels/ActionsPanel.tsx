import { useUIStore } from '../../stores/ui-store';
import { useProjectStore } from '../../stores/project-store';
import { Button } from '../ui/button';
import { Tooltip } from '../ui/tooltip';
import { Shape, addBasicShape } from '../../engine/shape';
import { ComponentInstance } from '../../engine/componentinstance';
import { cn } from '../../lib/utils';
import {
  Copy,
  ClipboardPaste,
  Trash2,
  FlipHorizontal2,
  FlipVertical2,
  RotateCw,
  Combine,
  Link,
  Square,
  Circle,
  Scissors,
} from 'lucide-react';

export default function ActionsPanel() {
  const selectedGlyphID = useUIStore((s) => s.selectedGlyphID);
  const selectedShape = useUIStore((s) => s.selectedShape);
  const setSelectedShape = useUIStore((s) => s.setSelectedShape);
  const showToast = useUIStore((s) => s.showToast);
  const project = useProjectStore((s) => s.project);
  const setGlyph = useProjectStore((s) => s.setGlyph);

  const glyph = project?.glyphs[selectedGlyphID];

  const withGlyph = (fn: (g: typeof glyph) => void) => {
    if (!glyph) {
      showToast('No glyph selected');
      return;
    }
    fn(glyph);
  };

  const handleCopy = () => {
    withGlyph((g) => {
      if (selectedShape < 0 || !g.shapes[selectedShape]) {
        showToast('Select a shape to copy');
        return;
      }
      const shape = g.shapes[selectedShape];
      const data = JSON.stringify(shape);
      navigator.clipboard.writeText(data).then(() => {
        showToast('Shape copied');
      });
    });
  };

  const handlePaste = () => {
    withGlyph((g) => {
      navigator.clipboard.readText().then((text) => {
        try {
          const data = JSON.parse(text);
          const newShapes = [...g.shapes, data];
          setGlyph(selectedGlyphID, { ...g, shapes: newShapes });
          setSelectedShape(newShapes.length - 1);
          showToast('Shape pasted');
        } catch {
          showToast('Invalid clipboard data');
        }
      });
    });
  };

  const handleDelete = () => {
    withGlyph((g) => {
      if (selectedShape < 0 || !g.shapes[selectedShape]) {
        showToast('Select a shape to delete');
        return;
      }
      const newShapes = g.shapes.filter((_, i) => i !== selectedShape);
      setGlyph(selectedGlyphID, { ...g, shapes: newShapes });
      setSelectedShape(Math.min(selectedShape, newShapes.length - 1));
      showToast('Shape deleted');
    });
  };

  const handleFlipH = () => {
    withGlyph((g) => {
      if (selectedShape >= 0 && g.shapes[selectedShape]) {
        const shape = g.shapes[selectedShape];
        if (shape instanceof Shape || (shape as Shape).flipEW) {
          (shape as Shape).flipEW();
        }
        setGlyph(selectedGlyphID, { ...g, shapes: [...g.shapes] });
        showToast('Flipped horizontal');
      }
    });
  };

  const handleFlipV = () => {
    withGlyph((g) => {
      if (selectedShape >= 0 && g.shapes[selectedShape]) {
        const shape = g.shapes[selectedShape];
        if (shape instanceof Shape || (shape as Shape).flipNS) {
          (shape as Shape).flipNS();
        }
        setGlyph(selectedGlyphID, { ...g, shapes: [...g.shapes] });
        showToast('Flipped vertical');
      }
    });
  };

  const handleRotate = () => {
    withGlyph((g) => {
      if (selectedShape >= 0 && g.shapes[selectedShape]) {
        const shape = g.shapes[selectedShape];
        if (shape instanceof Shape || (shape as Shape).rotate) {
          (shape as Shape).rotate(Math.PI / 2);
        }
        setGlyph(selectedGlyphID, { ...g, shapes: [...g.shapes] });
        showToast('Rotated 90');
      }
    });
  };

  const handleCombine = () => {
    withGlyph((g) => {
      if (g.shapes.length < 2) {
        showToast('Need at least 2 shapes to combine');
        return;
      }
      g.combineAllShapes?.();
      setGlyph(selectedGlyphID, { ...g, shapes: [...g.shapes] });
      showToast('Shapes combined');
    });
  };

  const handleAddComponent = () => {
    withGlyph((g) => {
      const components = project?.components ?? {};
      const firstId = Object.keys(components)[0];
      if (!firstId) {
        showToast('No components available');
        return;
      }
      const ci = new ComponentInstance({ link: firstId, name: `Instance of ${firstId}` });
      setGlyph(selectedGlyphID, { ...g, shapes: [...g.shapes, ci] });
      setSelectedShape(g.shapes.length);
      showToast('Component added');
    });
  };

  const handleAddRect = () => {
    withGlyph((g) => {
      const shape = addBasicShape('rect');
      setGlyph(selectedGlyphID, { ...g, shapes: [...g.shapes, shape] });
      setSelectedShape(g.shapes.length);
      showToast('Rectangle added');
    });
  };

  const handleAddOval = () => {
    withGlyph((g) => {
      const shape = addBasicShape('oval');
      setGlyph(selectedGlyphID, { ...g, shapes: [...g.shapes, shape] });
      setSelectedShape(g.shapes.length);
      showToast('Oval added');
    });
  };

  const actions = [
    { icon: Copy, label: 'Copy Shape', onClick: handleCopy },
    { icon: ClipboardPaste, label: 'Paste Shape', onClick: handlePaste },
    { icon: Trash2, label: 'Delete Shape', onClick: handleDelete },
    { icon: FlipHorizontal2, label: 'Flip Horizontal', onClick: handleFlipH },
    { icon: FlipVertical2, label: 'Flip Vertical', onClick: handleFlipV },
    { icon: RotateCw, label: 'Rotate 90', onClick: handleRotate },
    { icon: Combine, label: 'Combine Shapes', onClick: handleCombine },
    { icon: Link, label: 'Add Component', onClick: handleAddComponent },
    { icon: Square, label: 'Add Rectangle', onClick: handleAddRect },
    { icon: Circle, label: 'Add Oval', onClick: handleAddOval },
  ];

  return (
    <div className="grid grid-cols-5 gap-1">
      {actions.map((action) => (
        <Tooltip key={action.label} content={action.label} side="bottom">
          <Button
            variant="outline"
            size="icon"
            className="h-9 w-9"
            onClick={action.onClick}
          >
            <action.icon className="h-4 w-4" />
          </Button>
        </Tooltip>
      ))}
    </div>
  );
}
