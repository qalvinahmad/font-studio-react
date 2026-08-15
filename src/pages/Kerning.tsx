import { useState } from 'react';
import { useProjectStore } from '../stores/project-store';
import { useUIStore } from '../stores/ui-store';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Slider } from '../components/ui/slider';
import { ScrollArea } from '../components/ui/scroll-area';
import type { HKernData } from '../engine/types';

export default function Kerning() {
  const project = useProjectStore((s) => s.project);
  const setKernPair = useProjectStore((s) => s.setKernPair);
  const deleteKernPair = useProjectStore((s) => s.deleteKernPair);
  const [newLeft, setNewLeft] = useState('');
  const [newRight, setNewRight] = useState('');
  const [editValue, setEditValue] = useState<string | null>(null);

  const kerning = project?.kerning ?? {};

  const hexToChars = (hexArr: string[]) => {
    return hexArr
      .map((hex) => {
        try {
          const code = parseInt(hex.replace('0x', ''), 16);
          return String.fromCharCode(code);
        } catch {
          return hex;
        }
      })
      .join('');
  };

  const parseInput = (input: string): string[] => {
    return input
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => {
        if (s.startsWith('0x')) return s.toUpperCase();
        return '0x' + s.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0');
      });
  };

  const handleAddKern = () => {
    const left = parseInput(newLeft);
    const right = parseInput(newRight);
    if (left.length === 0 || right.length === 0) return;

    const id = `kern_${Date.now()}`;
    setKernPair(id, { leftgroup: left, rightgroup: right, value: 0 });
    setNewLeft('');
    setNewRight('');
  };

  const handleUpdateValue = (id: string, value: number) => {
    if (!project) return;
    const existing = kerning[id];
    if (existing) {
      setKernPair(id, { ...existing, value });
    }
  };

  const kernEntries = Object.entries(kerning);

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950">
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-6 py-4">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Kerning Pairs</h2>
          <p className="text-sm text-slate-500">{kernEntries.length} kern pairs</p>
        </div>
        <div className="flex gap-2 items-end">
          <div className="space-y-1">
            <Label className="text-xs">Left Group</Label>
            <Input
              value={newLeft}
              onChange={(e) => setNewLeft(e.target.value)}
              placeholder="e.g. A,T,V or 0x0041"
              className="h-8 w-48 text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Right Group</Label>
            <Input
              value={newRight}
              onChange={(e) => setNewRight(e.target.value)}
              placeholder="e.g. e,o,a or 0x0065"
              className="h-8 w-48 text-xs"
            />
          </div>
          <Button size="sm" className="h-8" onClick={handleAddKern}>
            Add Pair
          </Button>
        </div>
      </div>

      {/* Kern Pairs */}
      <ScrollArea className="flex-1 p-6">
        {kernEntries.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <h3 className="text-slate-900 dark:text-white font-medium mb-1">No kern pairs yet</h3>
            <p className="text-sm text-slate-500">Define spacing adjustments between character pairs</p>
          </div>
        ) : (
          <div className="space-y-3">
            {kernEntries.map(([id, kern]) => {
              const leftChars = hexToChars(kern.leftgroup);
              const rightChars = hexToChars(kern.rightgroup);
              const isEditing = editValue === id;

              return (
                <Card key={id} className="p-4 hover:border-violet-300 dark:hover:border-violet-600 transition-colors">
                  <div className="flex items-center gap-4">
                    {/* Preview */}
                    <div className="w-24 h-14 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 flex items-center justify-center text-xl font-serif text-slate-900 dark:text-white shrink-0">
                      <span>{leftChars}</span>
                      <span className="text-slate-400 mx-px">|</span>
                      <span>{rightChars}</span>
                    </div>

                    {/* Kern Value Slider */}
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs font-mono">{leftChars} | {rightChars}</Badge>
                          <span className="text-sm font-medium text-slate-900 dark:text-white">{kern.value}</span>
                        </div>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs"
                            onClick={() => setEditValue(isEditing ? null : id)}
                          >
                            {isEditing ? 'Done' : 'Edit'}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
                            onClick={() => deleteKernPair(id)}
                          >
                            Delete
                          </Button>
                        </div>
                      </div>
                      <Slider
                        min={-200}
                        max={200}
                        step={1}
                        value={kern.value}
                        onValueChange={(val) => handleUpdateValue(id, val)}
                        disabled={!isEditing}
                      />
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
