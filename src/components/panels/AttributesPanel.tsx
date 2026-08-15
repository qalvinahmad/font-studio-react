import { useUIStore } from '../../stores/ui-store';
import { useProjectStore } from '../../stores/project-store';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Checkbox } from '../ui/checkbox';
import { Button } from '../ui/button';
import { ScrollArea } from '../ui/scroll-area';
import { Shape } from '../../engine/shape';
import { ComponentInstance } from '../../engine/componentinstance';
import type { PathPointData } from '../../engine/types';
import { cn } from '../../lib/utils';
import { Lock, Unlock } from 'lucide-react';

function isShapeInstance(s: unknown): s is Shape {
  return s instanceof Shape || (s as { objtype?: string })?.objtype === 'shape';
}

function isComponentInstance(s: unknown): s is ComponentInstance {
  return (
    s instanceof ComponentInstance ||
    (s as { objtype?: string })?.objtype === 'componentinstance'
  );
}

function FieldRow({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <Label className="w-16 shrink-0 text-[10px] text-muted-foreground text-right">
        {label}
      </Label>
      {children}
    </div>
  );
}

function NumberInput({
  value,
  onChange,
  disabled,
}: {
  value: number;
  onChange: (v: number) => void;
  disabled?: boolean;
}) {
  return (
    <Input
      type="number"
      value={Math.round(value * 100) / 100}
      onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
      disabled={disabled}
      className="h-7 text-xs font-mono w-full"
    />
  );
}

function LockToggle({
  locked,
  onToggle,
}: {
  locked: boolean;
  onToggle: () => void;
}) {
  return (
    <button onClick={onToggle} className="shrink-0 text-muted-foreground hover:text-foreground">
      {locked ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
    </button>
  );
}

export default function AttributesPanel() {
  const selectedGlyphID = useUIStore((s) => s.selectedGlyphID);
  const selectedShape = useUIStore((s) => s.selectedShape);
  const selectedPoint = useUIStore((s) => s.selectedPoint);
  const selectedHandle = useUIStore((s) => s.selectedHandle);
  const project = useProjectStore((s) => s.project);
  const setGlyph = useProjectStore((s) => s.setGlyph);

  const glyph = project?.glyphs[selectedGlyphID];

  if (!glyph) {
    return (
      <div className="py-8 text-center text-sm text-muted-foreground">
        No glyph selected.
      </div>
    );
  }

  const shape =
    selectedShape >= 0 ? (glyph.shapes[selectedShape] as Shape | ComponentInstance | undefined) : undefined;

  // --- Shape attributes ---
  if (shape && isShapeInstance(shape)) {
    const s = shape as Shape;
    const maxes = s.path?.getMaxes() ?? { xmin: 0, ymin: 0, xmax: 0, ymax: 0 };
    const w = maxes.xmax - maxes.xmin;
    const h = maxes.ymax - maxes.ymin;

    const updateShape = (patch: Partial<Shape>) => {
      const newShapes = [...glyph.shapes];
      newShapes[selectedShape] = { ...s, ...patch } as Shape;
      setGlyph(selectedGlyphID, { ...glyph, shapes: newShapes });
    };

    return (
      <ScrollArea className="h-[400px]">
        <div className="space-y-3">
          <div className="rounded-md border border-border p-2 space-y-2">
            <div className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
              Shape
            </div>
            <FieldRow label="Name">
              <Input
                value={s.name}
                onChange={(e) => updateShape({ name: e.target.value })}
                className="h-7 text-xs"
              />
            </FieldRow>
            <FieldRow label="X">
              <NumberInput value={maxes.xmin} onChange={() => {}} />
              <LockToggle locked={s.xlock} onToggle={() => updateShape({ xlock: !s.xlock })} />
            </FieldRow>
            <FieldRow label="Y">
              <NumberInput value={maxes.ymax} onChange={() => {}} />
              <LockToggle locked={s.ylock} onToggle={() => updateShape({ ylock: !s.ylock })} />
            </FieldRow>
            <FieldRow label="Width">
              <NumberInput value={w} onChange={() => {}} />
              <LockToggle locked={s.wlock} onToggle={() => updateShape({ wlock: !s.wlock })} />
            </FieldRow>
            <FieldRow label="Height">
              <NumberInput value={h} onChange={() => {}} />
              <LockToggle locked={s.hlock} onToggle={() => updateShape({ hlock: !s.hlock })} />
            </FieldRow>
            <FieldRow label="">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <Checkbox
                  checked={s.ratiolock}
                  onCheckedChange={(c) => updateShape({ ratiolock: !!c })}
                />
                <span className="text-[10px] text-muted-foreground">Ratio Lock</span>
              </label>
            </FieldRow>
          </div>

          {selectedPoint >= 0 && s.path?.pathpoints?.[selectedPoint] && (
            <PointAttributes
              point={s.path.pathpoints[selectedPoint]}
              pointIndex={selectedPoint}
              shapeIndex={selectedShape}
              glyphID={selectedGlyphID}
              glyph={glyph}
              setGlyph={setGlyph}
              selectedHandle={selectedHandle}
            />
          )}
        </div>
      </ScrollArea>
    );
  }

  // --- Component Instance attributes ---
  if (shape && isComponentInstance(shape)) {
    const ci = shape as ComponentInstance;

    const updateCI = (patch: Partial<ComponentInstance>) => {
      const newShapes = [...glyph.shapes];
      newShapes[selectedShape] = { ...ci, ...patch } as ComponentInstance;
      setGlyph(selectedGlyphID, { ...glyph, shapes: newShapes });
    };

    return (
      <ScrollArea className="h-[400px]">
        <div className="space-y-3">
          <div className="rounded-md border border-border p-2 space-y-2">
            <div className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
              Component
            </div>
            <FieldRow label="Link">
              <Input
                value={ci.link}
                onChange={(e) => updateCI({ link: e.target.value })}
                className="h-7 text-xs font-mono"
              />
            </FieldRow>
            <FieldRow label="X">
              <NumberInput
                value={ci.translatex}
                onChange={(v) => updateCI({ translatex: v })}
              />
              <LockToggle locked={ci.xlock} onToggle={() => updateCI({ xlock: !ci.xlock })} />
            </FieldRow>
            <FieldRow label="Y">
              <NumberInput
                value={ci.translatey}
                onChange={(v) => updateCI({ translatey: v })}
              />
              <LockToggle locked={ci.ylock} onToggle={() => updateCI({ ylock: !ci.ylock })} />
            </FieldRow>
            <FieldRow label="ScaleW">
              <NumberInput
                value={ci.scalew}
                onChange={(v) => updateCI({ scalew: v })}
              />
            </FieldRow>
            <FieldRow label="ScaleH">
              <NumberInput
                value={ci.scaleh}
                onChange={(v) => updateCI({ scaleh: v })}
              />
            </FieldRow>
            <FieldRow label="Rotate">
              <NumberInput
                value={ci.rotation}
                onChange={(v) => updateCI({ rotation: v })}
              />
            </FieldRow>
            <div className="flex gap-4">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <Checkbox
                  checked={ci.flipew}
                  onCheckedChange={(c) => updateCI({ flipew: !!c })}
                />
                <span className="text-[10px] text-muted-foreground">Flip EW</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <Checkbox
                  checked={ci.flipns}
                  onCheckedChange={(c) => updateCI({ flipns: !!c })}
                />
                <span className="text-[10px] text-muted-foreground">Flip NS</span>
              </label>
            </div>
          </div>
        </div>
      </ScrollArea>
    );
  }

  // --- Glyph-level attributes ---
  const updateGlyph = (patch: Partial<typeof glyph>) => {
    setGlyph(selectedGlyphID, { ...glyph, ...patch });
  };

  return (
    <ScrollArea className="h-[400px]">
      <div className="space-y-3">
        <div className="rounded-md border border-border p-2 space-y-2">
          <div className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
            Glyph
          </div>
          <FieldRow label="Width">
            <NumberInput
              value={glyph.glyphwidth}
              onChange={(v) => updateGlyph({ glyphwidth: v })}
            />
          </FieldRow>
          <FieldRow label="">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <Checkbox
                checked={glyph.isautowide}
                onCheckedChange={(c) => updateGlyph({ isautowide: !!c })}
              />
              <span className="text-[10px] text-muted-foreground">Auto Width</span>
            </label>
          </FieldRow>
          <FieldRow label="LSB">
            <NumberInput
              value={typeof glyph.leftsidebearing === 'number' ? glyph.leftsidebearing : 0}
              onChange={(v) => updateGlyph({ leftsidebearing: v })}
            />
          </FieldRow>
          <FieldRow label="RSB">
            <NumberInput
              value={typeof glyph.rightsidebearing === 'number' ? glyph.rightsidebearing : 0}
              onChange={(v) => updateGlyph({ rightsidebearing: v })}
            />
          </FieldRow>
        </div>
      </div>
    </ScrollArea>
  );
}

function PointAttributes({
  point,
  pointIndex,
  shapeIndex,
  glyphID,
  glyph,
  setGlyph,
  selectedHandle,
}: {
  point: PathPointData;
  pointIndex: number;
  shapeIndex: number;
  glyphID: string;
  glyph: { shapes: unknown[] };
  setGlyph: (id: string, g: typeof glyph) => void;
  selectedHandle: '' | 'H1' | 'H2';
}) {
  const updatePoint = (coordKey: 'P' | 'H1' | 'H2', axis: 'x' | 'y', value: number) => {
    const newShapes = [...glyph.shapes];
    const shape = newShapes[shapeIndex] as Shape;
    const pp = shape.path.pathpoints[pointIndex];
    const coord = pp[coordKey];
    coord[axis] = value;
    shape.path.changed();
    setGlyph(glyphID, { ...glyph, shapes: newShapes });
  };

  const setPointType = (type: PathPointData['type']) => {
    const newShapes = [...glyph.shapes];
    const shape = newShapes[shapeIndex] as Shape;
    shape.path.pathpoints[pointIndex].type = type;
    shape.path.changed();
    setGlyph(glyphID, { ...glyph, shapes: newShapes });
  };

  const pointTypes: PathPointData['type'][] = ['corner', 'flat', 'symmetric'];

  return (
    <div className="rounded-md border border-border p-2 space-y-2">
      <div className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
        Point {pointIndex + 1}
      </div>

      <div className="flex gap-1">
        {pointTypes.map((t) => (
          <Button
            key={t}
            variant={point.type === t ? 'default' : 'outline'}
            size="sm"
            className="h-6 text-[10px] flex-1 capitalize"
            onClick={() => setPointType(t)}
          >
            {t}
          </Button>
        ))}
      </div>

      <FieldRow label="X">
        <NumberInput
          value={point.P.x}
          onChange={(v) => updatePoint('P', 'x', v)}
        />
        <LockToggle
          locked={point.P.xlock}
          onToggle={() => {
            point.P.xlock = !point.P.xlock;
          }}
        />
      </FieldRow>
      <FieldRow label="Y">
        <NumberInput
          value={point.P.y}
          onChange={(v) => updatePoint('P', 'y', v)}
        />
        <LockToggle
          locked={point.P.ylock}
          onToggle={() => {
            point.P.ylock = !point.P.ylock;
          }}
        />
      </FieldRow>

      {point.useh1 && (
        <>
          <div className="text-[10px] text-muted-foreground mt-1">Handle 1</div>
          <FieldRow label="H1 X">
            <NumberInput
              value={point.H1.x}
              onChange={(v) => updatePoint('H1', 'x', v)}
            />
          </FieldRow>
          <FieldRow label="H1 Y">
            <NumberInput
              value={point.H1.y}
              onChange={(v) => updatePoint('H1', 'y', v)}
            />
          </FieldRow>
        </>
      )}

      {point.useh2 && (
        <>
          <div className="text-[10px] text-muted-foreground mt-1">Handle 2</div>
          <FieldRow label="H2 X">
            <NumberInput
              value={point.H2.x}
              onChange={(v) => updatePoint('H2', 'x', v)}
            />
          </FieldRow>
          <FieldRow label="H2 Y">
            <NumberInput
              value={point.H2.y}
              onChange={(v) => updatePoint('H2', 'y', v)}
            />
          </FieldRow>
        </>
      )}
    </div>
  );
}
