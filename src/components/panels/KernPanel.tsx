import { useState, useMemo } from 'react';
import { useUIStore } from '../../stores/ui-store';
import { useProjectStore } from '../../stores/project-store';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { Slider } from '../ui/slider';
import { Badge } from '../ui/badge';
import { ScrollArea } from '../ui/scroll-area';
import type { HKernData } from '../../engine/types';
import { cn } from '../../lib/utils';
import { Plus, Trash2, X } from 'lucide-react';

function hexToChar(hex: string): string {
  try {
    const cleaned = hex.replace(/^0x/i, '');
    const chars: string[] = [];
    for (let i = 0; i < cleaned.length; i += 4) {
      const cp = parseInt(cleaned.substring(i, i + 4), 16);
      if (!isNaN(cp)) chars.push(String.fromCodePoint(cp));
    }
    return chars.join('');
  } catch {
    return hex;
  }
}

function makeKernId(): string {
  return `kern_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

export default function KernPanel() {
  const selectedKern = useUIStore((s) => s.selectedKern);
  const setSelectedKern = useUIStore((s) => s.setSelectedKern);
  const project = useProjectStore((s) => s.project);
  const setKernPair = useProjectStore((s) => s.setKernPair);
  const deleteKernPair = useProjectStore((s) => s.deleteKernPair);

  const kerning = project?.kerning ?? {};
  const kernPair = selectedKern ? kerning[selectedKern] : undefined;

  const [newLeftGlyph, setNewLeftGlyph] = useState('');
  const [newRightGlyph, setNewRightGlyph] = useState('');

  const allGlyphIds = useMemo(() => {
    if (!project) return [];
    return [
      ...Object.keys(project.glyphs),
      ...Object.keys(project.components),
    ];
  }, [project]);

  const handleAddPair = () => {
    const id = makeKernId();
    const newPair: HKernData = {
      leftgroup: [],
      rightgroup: [],
      value: 0,
    };
    setKernPair(id, newPair);
    setSelectedKern(id);
  };

  const updateKern = (patch: Partial<HKernData>) => {
    if (!selectedKern || !kernPair) return;
    setKernPair(selectedKern, { ...kernPair, ...patch });
  };

  const addGlyphToGroup = (side: 'leftgroup' | 'rightgroup', hexId: string) => {
    if (!kernPair || !hexId.trim()) return;
    const group = kernPair[side];
    if (group.includes(hexId)) return;
    updateKern({ [side]: [...group, hexId] });
  };

  const removeGlyphFromGroup = (side: 'leftgroup' | 'rightgroup', hexId: string) => {
    if (!kernPair) return;
    updateKern({
      [side]: kernPair[side].filter((id) => id !== hexId),
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">
          {Object.keys(kerning).length} pair{Object.keys(kerning).length !== 1 ? 's' : ''}
        </span>
        <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={handleAddPair}>
          <Plus className="h-3 w-3" />
          Add Pair
        </Button>
      </div>

      <ScrollArea className="h-[120px]">
        <div className="flex flex-col gap-0.5">
          {Object.keys(kerning).length === 0 && (
            <div className="py-4 text-center text-xs text-muted-foreground">
              No kern pairs.
            </div>
          )}
          {Object.entries(kerning).map(([id, pair]) => {
            const leftChars = hexToChar(pair.leftgroup.join(''));
            const rightChars = hexToChar(pair.rightgroup.join(''));
            const isSelected = id === selectedKern;

            return (
              <div
                key={id}
                onClick={() => setSelectedKern(id)}
                className={cn(
                  'flex items-center justify-between rounded px-2 py-1.5 cursor-pointer transition-colors',
                  isSelected
                    ? 'bg-primary/10 border border-primary/30'
                    : 'hover:bg-accent border border-transparent',
                )}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-sm font-medium truncate">
                    {leftChars || ' '}&thinsp;|&thinsp;{rightChars || ' '}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-muted-foreground">
                    {pair.value}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteKernPair(id);
                      if (selectedKern === id) setSelectedKern('');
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

      {kernPair ? (
        <div className="space-y-3 border-t border-border pt-3">
          <div className="space-y-2">
            <div className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
              Left Group
            </div>
            <div className="flex flex-wrap gap-1 min-h-[28px]">
              {kernPair.leftgroup.map((id) => (
                <Badge
                  key={id}
                  variant="secondary"
                  className="text-[10px] gap-1 pr-1"
                >
                  {hexToChar(id) || id}
                  <button
                    onClick={() => removeGlyphFromGroup('leftgroup', id)}
                    className="ml-0.5 hover:text-destructive"
                  >
                    <X className="h-2.5 w-2.5" />
                  </button>
                </Badge>
              ))}
              {kernPair.leftgroup.length === 0 && (
                <span className="text-[10px] text-muted-foreground">Empty</span>
              )}
            </div>
            <div className="flex gap-1">
              <Input
                placeholder="Hex ID (0x0041)"
                value={newLeftGlyph}
                onChange={(e) => setNewLeftGlyph(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    addGlyphToGroup('leftgroup', newLeftGlyph.trim());
                    setNewLeftGlyph('');
                  }
                }}
                className="h-7 text-xs flex-1"
              />
              <Button
                variant="outline"
                size="sm"
                className="h-7 text-xs"
                onClick={() => {
                  addGlyphToGroup('leftgroup', newLeftGlyph.trim());
                  setNewLeftGlyph('');
                }}
              >
                <Plus className="h-3 w-3" />
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
              Right Group
            </div>
            <div className="flex flex-wrap gap-1 min-h-[28px]">
              {kernPair.rightgroup.map((id) => (
                <Badge
                  key={id}
                  variant="secondary"
                  className="text-[10px] gap-1 pr-1"
                >
                  {hexToChar(id) || id}
                  <button
                    onClick={() => removeGlyphFromGroup('rightgroup', id)}
                    className="ml-0.5 hover:text-destructive"
                  >
                    <X className="h-2.5 w-2.5" />
                  </button>
                </Badge>
              ))}
              {kernPair.rightgroup.length === 0 && (
                <span className="text-[10px] text-muted-foreground">Empty</span>
              )}
            </div>
            <div className="flex gap-1">
              <Input
                placeholder="Hex ID (0x0041)"
                value={newRightGlyph}
                onChange={(e) => setNewRightGlyph(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    addGlyphToGroup('rightgroup', newRightGlyph.trim());
                    setNewRightGlyph('');
                  }
                }}
                className="h-7 text-xs flex-1"
              />
              <Button
                variant="outline"
                size="sm"
                className="h-7 text-xs"
                onClick={() => {
                  addGlyphToGroup('rightgroup', newRightGlyph.trim());
                  setNewRightGlyph('');
                }}
              >
                <Plus className="h-3 w-3" />
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
                Kern Value
              </div>
              <span className="font-mono text-xs">{kernPair.value}</span>
            </div>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                value={kernPair.value}
                onChange={(e) => updateKern({ value: parseInt(e.target.value) || 0 })}
                className="h-7 text-xs font-mono w-20"
              />
              <Slider
                value={kernPair.value}
                min={-200}
                max={200}
                step={1}
                onValueChange={(v) => updateKern({ value: v })}
                className="flex-1"
              />
            </div>
          </div>

          <div className="rounded-md border border-border bg-secondary/30 p-3">
            <div className="text-[10px] font-medium text-muted-foreground mb-2">
              Preview
            </div>
            <div className="flex items-center justify-center gap-0 overflow-hidden">
              {kernPair.leftgroup.map((id) => {
                const char = hexToChar(id);
                return (
                  <span key={`l-${id}`} className="text-3xl font-serif leading-none">
                    {char || '?'}
                  </span>
                );
              })}
              <span
                className="text-3xl font-serif leading-none"
                style={{ marginLeft: `${kernPair.value}px` }}
              >
              </span>
              {kernPair.rightgroup.map((id) => {
                const char = hexToChar(id);
                return (
                  <span key={`r-${id}`} className="text-3xl font-serif leading-none">
                    {char || '?'}
                  </span>
                );
              })}
              {kernPair.leftgroup.length === 0 && kernPair.rightgroup.length === 0 && (
                <span className="text-xs text-muted-foreground">
                  Add glyphs to preview
                </span>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="py-6 text-center text-xs text-muted-foreground border-t border-border">
          Select a kern pair to edit.
        </div>
      )}
    </div>
  );
}
