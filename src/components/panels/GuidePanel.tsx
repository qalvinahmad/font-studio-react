import { useState } from 'react';
import { useUIStore } from '../../stores/ui-store';
import { useProjectStore } from '../../stores/project-store';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { Checkbox } from '../ui/checkbox';
import { ScrollArea } from '../ui/scroll-area';
import type { GuideData } from '../../engine/types';
import { cn } from '../../lib/utils';
import { Plus, Trash2, Minus, Columns3 } from 'lucide-react';

const GUIDE_COLORS = [
  'rgb(255,0,0)',
  'rgb(0,170,225)',
  'rgb(0,200,0)',
  'rgb(255,140,0)',
  'rgb(180,0,255)',
  'rgb(255,0,180)',
  'rgb(0,200,200)',
  'rgb(200,200,0)',
];

function makeGuideId(): string {
  return `guide_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

export default function GuidePanel() {
  const project = useProjectStore((s) => s.project);
  const updateProjectSettings = useProjectStore((s) => s.updateProjectSettings);

  const guides: GuideData[] = project?.projectsettings?.guidelines ?? [];

  const updateGuides = (next: GuideData[]) => {
    updateProjectSettings({ guidelines: next });
  };

  const addGuide = (type: 'horizontal' | 'vertical') => {
    const newGuide: GuideData = {
      type,
      name: `${type} guide`,
      location: type === 'horizontal' ? 400 : 200,
      color: GUIDE_COLORS[guides.length % GUIDE_COLORS.length],
      visible: true,
      showname: true,
      editable: true,
    };
    updateGuides([...guides, newGuide]);
  };

  const updateGuide = (index: number, patch: Partial<GuideData>) => {
    const next = [...guides];
    next[index] = { ...next[index], ...patch };
    updateGuides(next);
  };

  const deleteGuide = (index: number) => {
    updateGuides(guides.filter((_, i) => i !== index));
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          className="h-7 text-xs gap-1 flex-1"
          onClick={() => addGuide('horizontal')}
        >
          <Minus className="h-3 w-3" />
          Horizontal
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="h-7 text-xs gap-1 flex-1"
          onClick={() => addGuide('vertical')}
        >
          <Columns3 className="h-3 w-3" />
          Vertical
        </Button>
      </div>

      <ScrollArea className="h-[350px]">
        <div className="flex flex-col gap-2">
          {guides.length === 0 && (
            <div className="py-8 text-center text-xs text-muted-foreground">
              No guides. Add one above.
            </div>
          )}

          {guides.map((guide, index) => (
            <div
              key={index}
              className={cn(
                'rounded-md border p-2 space-y-2',
                guide.visible ? 'border-border' : 'border-border/50 opacity-60',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <div
                    className="h-3 w-3 rounded-full shrink-0"
                    style={{ backgroundColor: guide.color }}
                  />
                  <Input
                    value={guide.name}
                    onChange={(e) => updateGuide(index, { name: e.target.value })}
                    className="h-6 text-xs flex-1"
                  />
                </div>

                <button
                  onClick={() => deleteGuide(index)}
                  className="shrink-0 p-1 text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] text-muted-foreground">
                    {guide.type === 'horizontal' ? 'Y Position' : 'X Position'}
                  </label>
                  <Input
                    type="number"
                    value={guide.location}
                    onChange={(e) =>
                      updateGuide(index, { location: parseFloat(e.target.value) || 0 })
                    }
                    className="h-6 text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] text-muted-foreground">Color</label>
                  <div className="flex items-center gap-1">
                    <input
                      type="color"
                      value={
                        guide.color.startsWith('#')
                          ? guide.color
                          : rgbToHex(guide.color)
                      }
                      onChange={(e) => updateGuide(index, { color: e.target.value })}
                      className="h-6 w-8 rounded cursor-pointer border-0 p-0"
                    />
                    <Input
                      value={guide.color}
                      onChange={(e) => updateGuide(index, { color: e.target.value })}
                      className="h-6 text-[10px] font-mono flex-1"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <Checkbox
                    checked={guide.visible}
                    onCheckedChange={(c) => updateGuide(index, { visible: !!c })}
                  />
                  <span className="text-[10px] text-muted-foreground">Visible</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <Checkbox
                    checked={guide.showname}
                    onCheckedChange={(c) => updateGuide(index, { showname: !!c })}
                  />
                  <span className="text-[10px] text-muted-foreground">Show Name</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <Checkbox
                    checked={guide.editable}
                    onCheckedChange={(c) => updateGuide(index, { editable: !!c })}
                  />
                  <span className="text-[10px] text-muted-foreground">Editable</span>
                </label>
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}

function rgbToHex(rgb: string): string {
  const match = rgb.match(/rgb\((\d+),(\d+),(\d+)\)/);
  if (!match) return '#000000';
  const r = parseInt(match[1]).toString(16).padStart(2, '0');
  const g = parseInt(match[2]).toString(16).padStart(2, '0');
  const b = parseInt(match[3]).toString(16).padStart(2, '0');
  return `#${r}${g}${b}`;
}
