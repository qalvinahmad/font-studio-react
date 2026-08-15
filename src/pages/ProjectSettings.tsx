import { useState } from 'react';
import { useProjectStore } from '../stores/project-store';
import { useUIStore } from '../stores/ui-store';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Checkbox } from '../components/ui/checkbox';
import { ScrollArea } from '../components/ui/scroll-area';
import type { ProjectSettings } from '../engine/types';

export default function ProjectSettings() {
  const project = useProjectStore((s) => s.project);
  const updateProjectSettings = useProjectStore((s) => s.updateProjectSettings);
  const showToast = useUIStore((s) => s.showToast);
  const [customBegin, setCustomBegin] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  const settings = project?.projectsettings;

  if (!settings) {
    return (
      <div className="flex-1 flex items-center justify-center text-slate-500">
        No project loaded
      </div>
    );
  }

  const glyphRange = settings.glyphrange;

  const toggleRange = (field: keyof typeof glyphRange) => {
    updateProjectSettings({
      glyphrange: {
        ...glyphRange,
        [field]: !glyphRange[field],
      },
    });
  };

  const addCustomRange = () => {
    const begin = parseInt(customBegin, 16);
    const end = parseInt(customEnd, 16);
    if (isNaN(begin) || isNaN(end) || begin >= end) {
      showToast('Invalid hex range');
      return;
    }
    updateProjectSettings({
      glyphrange: {
        ...glyphRange,
        custom: [...glyphRange.custom, { begin, end }],
      },
    });
    setCustomBegin('');
    setCustomEnd('');
  };

  const removeCustomRange = (index: number) => {
    const custom = [...glyphRange.custom];
    custom.splice(index, 1);
    updateProjectSettings({
      glyphrange: { ...glyphRange, custom },
    });
  };

  const handleDisplayChange = (field: keyof ProjectSettings, value: boolean) => {
    updateProjectSettings({ [field]: value });
  };

  const ranges = [
    { key: 'basiclatin', label: 'Basic Latin', range: 'U+0020 - U+007E', count: 95 },
    { key: 'latinsupplement', label: 'Latin Supplement', range: 'U+0080 - U+00FF', count: 128 },
    { key: 'latinextendeda', label: 'Latin Extended-A', range: 'U+0100 - U+017F', count: 128 },
    { key: 'latinextendedb', label: 'Latin Extended-B', range: 'U+0180 - U+024F', count: 208 },
  ] as const;

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950">
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-6 py-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Project Settings</h2>
        <p className="text-sm text-slate-500">Configure glyph ranges, display, and export options</p>
      </div>

      <ScrollArea className="flex-1 p-6">
        <div className="max-w-3xl space-y-6">
          {/* Glyph Ranges */}
          <Card className="p-6 space-y-4">
            <h3 className="font-medium text-slate-900 dark:text-white">Glyph Ranges</h3>
            <p className="text-sm text-slate-500">Select which Unicode ranges to include in your font.</p>
            <div className="space-y-3">
              {ranges.map((r) => (
                <div key={r.key} className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <Checkbox
                    checked={glyphRange[r.key] as boolean}
                    onCheckedChange={() => toggleRange(r.key)}
                  />
                  <div className="flex-1">
                    <span className="text-sm font-medium text-slate-900 dark:text-white">{r.label}</span>
                    <span className="text-xs text-slate-500 ml-2">{r.range}</span>
                  </div>
                  <span className="text-xs text-slate-400">{r.count} glyphs</span>
                </div>
              ))}
            </div>

            {/* Custom Ranges */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-700">
              <Label className="text-sm mb-2 block">Custom Ranges</Label>
              <div className="flex gap-2 mb-3">
                <Input
                  value={customBegin}
                  onChange={(e) => setCustomBegin(e.target.value)}
                  placeholder="Begin hex (e.g. 0E00)"
                  className="h-8 w-40 text-xs font-mono"
                />
                <Input
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  placeholder="End hex (e.g. 0E7F)"
                  className="h-8 w-40 text-xs font-mono"
                />
                <Button size="sm" variant="outline" className="h-8" onClick={addCustomRange}>
                  Add
                </Button>
              </div>
              {glyphRange.custom.length > 0 && (
                <div className="space-y-1">
                  {glyphRange.custom.map((cr, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs font-mono text-slate-600 dark:text-slate-400">
                      <span>U+{cr.begin.toString(16).toUpperCase().padStart(4, '0')} - U+{cr.end.toString(16).toUpperCase().padStart(4, '0')}</span>
                      <button
                        className="text-red-400 hover:text-red-600 ml-auto"
                        onClick={() => removeCustomRange(i)}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>

          {/* Display Settings */}
          <Card className="p-6 space-y-4">
            <h3 className="font-medium text-slate-900 dark:text-white">Display Settings</h3>
            <div className="space-y-3">
              {[
                { field: 'showoutline' as const, label: 'Show Outlines', desc: 'Display glyph outlines on the canvas' },
                { field: 'showfill' as const, label: 'Show Fill', desc: 'Display filled glyph shapes' },
                { field: 'showcontextglyphguides' as const, label: 'Show Context Glyph Guides', desc: 'Show guidelines from adjacent glyphs' },
                { field: 'renderpointssnappedtogrid' as const, label: 'Render Points Snapped to Grid', desc: 'Visually snap control points to grid' },
              ].map((item) => (
                <div key={item.field} className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <Checkbox
                    checked={settings[item.field] as boolean}
                    onCheckedChange={(checked) => handleDisplayChange(item.field, checked)}
                  />
                  <div>
                    <span className="text-sm font-medium text-slate-900 dark:text-white">{item.label}</span>
                    <p className="text-xs text-slate-500">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Snap Settings */}
          <Card className="p-6 space-y-4">
            <h3 className="font-medium text-slate-900 dark:text-white">Snap Settings</h3>
            <div className="space-y-3">
              {[
                { field: 'snaptogrid' as const, label: 'Snap to Grid', desc: 'Snap points to grid intersections' },
                { field: 'snaptoguides' as const, label: 'Snap to Guides', desc: 'Snap points to guide lines' },
              ].map((item) => (
                <div key={item.field} className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <Checkbox
                    checked={settings[item.field] as boolean}
                    onCheckedChange={(checked) => handleDisplayChange(item.field, checked)}
                  />
                  <div>
                    <span className="text-sm font-medium text-slate-900 dark:text-white">{item.label}</span>
                    <p className="text-xs text-slate-500">{item.desc}</p>
                  </div>
                </div>
              ))}
              <div className="flex items-center gap-3 p-3">
                <Label className="text-sm w-32">Snap Distance</Label>
                <Input
                  type="number"
                  value={settings.snapdistance}
                  onChange={(e) => updateProjectSettings({ snapdistance: parseInt(e.target.value) || 10 })}
                  className="h-8 w-24 text-xs"
                />
              </div>
            </div>
          </Card>

          {/* Export Settings */}
          <Card className="p-6 space-y-4">
            <h3 className="font-medium text-slate-900 dark:text-white">Export Settings</h3>
            <div className="space-y-3">
              {[
                { field: 'roundotfvalues' as const, label: 'Round OTF Values', desc: 'Round coordinate values in exported font' },
                { field: 'combleshapesonexport' as const, label: 'Combine Shapes on Export', desc: 'Merge overlapping shapes when exporting' },
                { field: 'formatsavefile' as const, label: 'Pretty-print Save File', desc: 'Format JSON with indentation in save files' },
              ].map((item) => (
                <div key={item.field} className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <Checkbox
                    checked={settings[item.field] as boolean}
                    onCheckedChange={(checked) => handleDisplayChange(item.field, checked)}
                  />
                  <div>
                    <span className="text-sm font-medium text-slate-900 dark:text-white">{item.label}</span>
                    <p className="text-xs text-slate-500">{item.desc}</p>
                  </div>
                </div>
              ))}
              <div className="flex items-center gap-3 p-3">
                <Label className="text-sm w-44">SVG Precision</Label>
                <Input
                  type="number"
                  min={0}
                  max={10}
                  value={settings.svgprecision}
                  onChange={(e) => updateProjectSettings({ svgprecision: parseInt(e.target.value) || 3 })}
                  className="h-8 w-24 text-xs"
                />
              </div>
            </div>
          </Card>
        </div>
      </ScrollArea>
    </div>
  );
}
