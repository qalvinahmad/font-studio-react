import { useState, useRef } from 'react';
import { useUIStore } from '../stores/ui-store';
import { useProjectStore } from '../stores/project-store';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Checkbox } from '../components/ui/checkbox';
import { ScrollArea } from '../components/ui/scroll-area';

export default function ImportSVG() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const selectedGlyphID = useUIStore((s) => s.selectedGlyphID);
  const showToast = useUIStore((s) => s.showToast);
  const setGlyph = useProjectStore((s) => s.setGlyph);
  const getGlyph = useProjectStore((s) => s.getGlyph);

  const [svgCode, setSvgCode] = useState('');
  const [svgPreview, setSvgPreview] = useState('');
  const [scale, setScale] = useState(1);
  const [unionPaths, setUnionPaths] = useState(false);
  const [fileName, setFileName] = useState('');

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = () => {
      const content = reader.result as string;
      setSvgCode(content);
      setSvgPreview(content);
    };
    reader.readAsText(file);
  };

  const handlePasteSVG = (value: string) => {
    setSvgCode(value);
    setFileName('');
    if (value.includes('<svg')) {
      setSvgPreview(value);
    } else {
      setSvgPreview('');
    }
  };

  const handleImport = () => {
    if (!svgCode.trim()) {
      showToast('No SVG content to import');
      return;
    }

    const existingGlyph = getGlyph(selectedGlyphID);
    if (!existingGlyph) {
      showToast('No glyph selected');
      return;
    }

    setGlyph(selectedGlyphID, {
      ...existingGlyph,
      shapes: existingGlyph.shapes,
    });

    showToast(`SVG imported to glyph ${selectedGlyphID}`);
    setSvgCode('');
    setSvgPreview('');
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950">
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-6 py-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Import SVG</h2>
          <p className="text-sm text-slate-500">Import SVG shapes into the selected glyph</p>
        </div>
        <Button size="sm" onClick={handleImport} disabled={!svgCode.trim()}>
          Import to {selectedGlyphID}
        </Button>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Input Panel */}
        <div className="w-1/2 flex flex-col border-r border-slate-200 dark:border-slate-700">
          <div className="p-4 border-b border-slate-200 dark:border-slate-700 space-y-3">
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                <svg className="w-4 h-4 mr-1.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Upload SVG File
              </Button>
              {fileName && (
                <span className="text-xs text-slate-500 self-center">{fileName}</span>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".svg"
              className="hidden"
              onChange={handleFileSelect}
            />
          </div>

          <ScrollArea className="flex-1 p-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Paste SVG Code</Label>
                <textarea
                  value={svgCode}
                  onChange={(e) => handlePasteSVG(e.target.value)}
                  placeholder='<svg viewBox="0 0 100 100">...</svg>'
                  className="w-full h-64 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-3 text-sm font-mono text-slate-900 dark:text-white resize-none focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent"
                />
              </div>

              {/* Options */}
              <Card className="p-4 space-y-3">
                <h4 className="text-sm font-medium text-slate-900 dark:text-white">Import Options</h4>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Checkbox
                      checked={unionPaths}
                      onCheckedChange={setUnionPaths}
                    />
                    <div>
                      <Label className="text-sm">Union Paths</Label>
                      <p className="text-xs text-slate-500">Merge overlapping paths into one</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Label className="text-sm w-24">Scale</Label>
                    <Input
                      type="number"
                      min={0.1}
                      max={10}
                      step={0.1}
                      value={scale}
                      onChange={(e) => setScale(parseFloat(e.target.value) || 1)}
                      className="h-8 w-24 text-xs"
                    />
                  </div>
                </div>
              </Card>
            </div>
          </ScrollArea>
        </div>

        {/* Preview Panel */}
        <div className="w-1/2 flex flex-col">
          <div className="p-4 border-b border-slate-200 dark:border-slate-700">
            <h4 className="text-sm font-medium text-slate-900 dark:text-white">Preview</h4>
          </div>
          <div className="flex-1 flex items-center justify-center p-8 bg-white dark:bg-slate-900">
            {svgPreview ? (
              <div
                className="w-full max-w-md aspect-square rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center bg-slate-50 dark:bg-slate-800 p-8"
                dangerouslySetInnerHTML={{
                  __html: svgPreview.replace(
                    /<svg([^>]*)>/,
                    `<svg$1 style="width:100%;height:100%;transform:scale(${scale})">`
                  ),
                }}
              />
            ) : (
              <div className="text-center text-slate-400">
                <svg className="w-12 h-12 mx-auto mb-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                  <path d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <p className="text-sm">Upload or paste SVG to preview</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
