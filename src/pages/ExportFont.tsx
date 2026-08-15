import { useState } from 'react';
import { useProjectStore } from '../stores/project-store';
import { useUIStore } from '../stores/ui-store';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Label } from '../components/ui/label';
import { Checkbox } from '../components/ui/checkbox';
import { Select } from '../components/ui/select';
import { ScrollArea } from '../components/ui/scroll-area';
import { saveFile } from '../engine/functions';

type ExportFormat = 'otf' | 'ttf' | 'woff' | 'woff2';

const FORMAT_INFO: Record<ExportFormat, { label: string; mime: string; ext: string }> = {
  otf: { label: 'OpenType (.otf)', mime: 'font/otf', ext: '.otf' },
  ttf: { label: 'TrueType (.ttf)', mime: 'font/ttf', ext: '.ttf' },
  woff: { label: 'WOFF (.woff)', mime: 'font/woff', ext: '.woff' },
  woff2: { label: 'WOFF2 (.woff2)', mime: 'font/woff2', ext: '.woff2' },
};

export default function ExportFont() {
  const project = useProjectStore((s) => s.project);
  const showToast = useUIStore((s) => s.showToast);

  const [format, setFormat] = useState<ExportFormat>('otf');
  const [roundValues, setRoundValues] = useState(true);
  const [combineShapes, setCombineShapes] = useState(false);

  const settings = project?.projectsettings;
  const glyphCount = project ? Object.keys(project.glyphs).length : 0;
  const componentCount = project ? Object.keys(project.components).length : 0;
  const kernCount = project ? Object.keys(project.kerning).length : 0;

  const handleExport = () => {
    if (!project) {
      showToast('No project to export');
      return;
    }

    try {
      const saveData = {
        projectsettings: settings,
        metadata: project.metadata,
        glyphs: project.glyphs,
        ligatures: project.ligatures,
        components: project.components,
        kerning: project.kerning,
      };

      const jsonStr = JSON.stringify(saveData, null, roundValues ? 2 : undefined);
      const fname = `${settings?.name || 'font'}${FORMAT_INFO[format].ext}.json`;
      saveFile(fname, jsonStr, FORMAT_INFO[format].mime);
      showToast(`Font exported as ${FORMAT_INFO[format].label}`);
    } catch (err) {
      showToast('Export failed. See console for details.');
      console.error(err);
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950">
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-6 py-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Export Font</h2>
          <p className="text-sm text-slate-500">Export your font to various formats</p>
        </div>
        <Button onClick={handleExport} disabled={!project}>
          Export {FORMAT_INFO[format].label.split(' ')[0]}
        </Button>
      </div>

      <ScrollArea className="flex-1 p-6">
        <div className="max-w-2xl space-y-6">
          {/* Font Info */}
          <Card className="p-6">
            <h3 className="font-medium text-slate-900 dark:text-white mb-4">Font Summary</h3>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
                <p className="text-2xl font-bold text-violet-500">{glyphCount}</p>
                <p className="text-xs text-slate-500">Glyphs</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
                <p className="text-2xl font-bold text-violet-500">{componentCount}</p>
                <p className="text-xs text-slate-500">Components</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
                <p className="text-2xl font-bold text-violet-500">{kernCount}</p>
                <p className="text-xs text-slate-500">Kern Pairs</p>
              </div>
            </div>
          </Card>

          {/* Format Selection */}
          <Card className="p-6 space-y-4">
            <h3 className="font-medium text-slate-900 dark:text-white">Export Format</h3>
            <div className="grid grid-cols-2 gap-3">
              {(Object.keys(FORMAT_INFO) as ExportFormat[]).map((f) => (
                <button
                  key={f}
                  onClick={() => setFormat(f)}
                  className={`p-4 rounded-xl border-2 text-left transition-all ${
                    format === f
                      ? 'border-violet-500 bg-violet-50 dark:bg-violet-950'
                      : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  <p className={`font-medium ${format === f ? 'text-violet-700 dark:text-violet-300' : 'text-slate-900 dark:text-white'}`}>
                    {FORMAT_INFO[f].label}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">{FORMAT_INFO[f].ext}</p>
                </button>
              ))}
            </div>
          </Card>

          {/* Export Options */}
          <Card className="p-6 space-y-4">
            <h3 className="font-medium text-slate-900 dark:text-white">Export Options</h3>
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50">
                <Checkbox
                  checked={roundValues}
                  onCheckedChange={setRoundValues}
                />
                <div>
                  <Label className="text-sm">Round Values</Label>
                  <p className="text-xs text-slate-500">Round coordinates to integers</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50">
                <Checkbox
                  checked={combineShapes}
                  onCheckedChange={setCombineShapes}
                />
                <div>
                  <Label className="text-sm">Combine Shapes</Label>
                  <p className="text-xs text-slate-500">Merge overlapping shapes before export</p>
                </div>
              </div>
            </div>
          </Card>

          {/* Preview Metrics */}
          {settings && (
            <Card className="p-6 space-y-4">
              <h3 className="font-medium text-slate-900 dark:text-white">Font Metrics Preview</h3>
              <div className="grid grid-cols-4 gap-3 text-sm">
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
                  <p className="text-xs text-slate-500">UPM</p>
                  <p className="font-mono font-medium text-slate-900 dark:text-white">{settings.upm}</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
                  <p className="text-xs text-slate-500">Ascender</p>
                  <p className="font-mono font-medium text-slate-900 dark:text-white">{settings.ascender}</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
                  <p className="text-xs text-slate-500">Descender</p>
                  <p className="font-mono font-medium text-slate-900 dark:text-white">{settings.descender}</p>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
                  <p className="text-xs text-slate-500">Cap Height</p>
                  <p className="font-mono font-medium text-slate-900 dark:text-white">{settings.capheight}</p>
                </div>
              </div>
            </Card>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
