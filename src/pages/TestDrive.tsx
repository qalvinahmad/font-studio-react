import { useState, useMemo } from 'react';
import { useProjectStore } from '../stores/project-store';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Slider } from '../components/ui/slider';
import { ScrollArea } from '../components/ui/scroll-area';

const SAMPLE_TEXT = 'The quick brown fox jumps over the lazy dog';

export default function TestDrive() {
  const project = useProjectStore((s) => s.project);
  const [text, setText] = useState(SAMPLE_TEXT);
  const [fontSize, setFontSize] = useState(48);
  const [lineHeight, setLineHeight] = useState(1.4);
  const settings = project?.projectsettings;

  const previewStyle = useMemo(() => ({
    fontSize: `${fontSize}px`,
    lineHeight: lineHeight,
  }), [fontSize, lineHeight]);

  const fontName = settings?.name || 'My Font';

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950">
      {/* Header Controls */}
      <div className="border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-6 py-4 space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Test Drive</h2>

        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type here to preview..."
          className="h-10 text-base"
        />

        <div className="flex gap-8 items-end">
          <div className="flex-1 space-y-1">
            <div className="flex items-center justify-between">
              <Label className="text-xs">Font Size</Label>
              <span className="text-xs text-slate-500">{fontSize}px</span>
            </div>
            <Slider
              min={8}
              max={200}
              step={1}
              value={fontSize}
              onValueChange={setFontSize}
            />
          </div>
          <div className="flex-1 space-y-1">
            <div className="flex items-center justify-between">
              <Label className="text-xs">Line Height</Label>
              <span className="text-xs text-slate-500">{lineHeight.toFixed(1)}</span>
            </div>
            <Slider
              min={0.8}
              max={3}
              step={0.1}
              value={lineHeight}
              onValueChange={setLineHeight}
            />
          </div>
        </div>
      </div>

      {/* Preview Area */}
      <ScrollArea className="flex-1 p-8">
        <div className="max-w-4xl mx-auto space-y-10">
          {/* Main Preview */}
          <div
            className="p-8 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-sm min-h-[200px]"
            style={previewStyle}
          >
            <p className="text-slate-900 dark:text-white whitespace-pre-wrap break-words">
              {text || 'Start typing...'}
            </p>
          </div>

          {/* Size Comparison */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-slate-700 dark:text-slate-300">Size Comparison</h3>
            {[12, 16, 24, 36, 48, 72, 96].map((size) => (
              <div
                key={size}
                className="flex items-baseline gap-4 py-2 border-b border-slate-100 dark:border-slate-800"
              >
                <span className="text-xs text-slate-400 w-12 shrink-0 font-mono">{size}px</span>
                <p
                  className="text-slate-900 dark:text-white truncate"
                  style={{ fontSize: `${size}px`, lineHeight: 1.2 }}
                >
                  {text || 'Aa Bb Cc'}
                </p>
              </div>
            ))}
          </div>

          {/* Context Glyphs */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-slate-700 dark:text-slate-300">Alphabet</h3>
            <div
              className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              style={{ fontSize: '32px', lineHeight: 1.6 }}
            >
              <p className="text-slate-900 dark:text-white">
                ABCDEFGHIJKLMNOPQRSTUVWXYZ
              </p>
              <p className="text-slate-900 dark:text-white">
                abcdefghijklmnopqrstuvwxyz
              </p>
              <p className="text-slate-900 dark:text-white">
                0123456789 !@#$%^&*()
              </p>
            </div>
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}
