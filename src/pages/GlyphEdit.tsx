import { useUIStore } from '../stores/ui-store';
import { useProjectStore } from '../stores/project-store';
import { FontCanvas } from '../components/canvas/FontCanvas';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { ScrollArea } from '../components/ui/scroll-area';
import { Button } from '../components/ui/button';

export default function GlyphEdit() {
  const selectedGlyphID = useUIStore((s) => s.selectedGlyphID);
  const setSelectedGlyph = useUIStore((s) => s.setSelectedGlyph);
  const project = useProjectStore((s) => s.project);
  const updateProjectSettings = useProjectStore((s) => s.updateProjectSettings);

  const glyph = project?.glyphs[selectedGlyphID];
  const settings = project?.projectsettings;

  const hexToChar = (hex: string) => {
    try {
      const code = parseInt(hex, 16);
      return String.fromCharCode(code);
    } catch {
      return '';
    }
  };

  return (
    <div className="flex-1 flex overflow-hidden">
      {/* Main Canvas */}
      <FontCanvas className="flex-1" />

      {/* Side Panel */}
      <div className="w-72 border-l border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex flex-col">
        <ScrollArea className="flex-1 p-4 space-y-5">
          {/* Current Glyph Display */}
          <div className="text-center">
            <div className="w-20 h-24 mx-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-4xl font-serif text-slate-900 dark:text-white mb-2">
              {hexToChar(selectedGlyphID)}
            </div>
            <p className="text-xs text-slate-500 font-mono">{selectedGlyphID}</p>
          </div>

          {/* Glyph Name */}
          <div className="space-y-2">
            <Label>Glyph Name</Label>
            <Input
              value={glyph?.name ?? ''}
              readOnly
              className="h-8 text-xs bg-slate-50 dark:bg-slate-800"
            />
          </div>

          {/* Width */}
          <div className="space-y-2">
            <Label>Glyph Width</Label>
            <Input
              type="number"
              value={glyph?.glyphwidth ?? 0}
              readOnly
              className="h-8 text-xs bg-slate-50 dark:bg-slate-800"
            />
          </div>

          {/* Side Bearings */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>LSB</Label>
              <Input
                type="number"
                value={glyph?.leftsidebearing === false ? (settings?.defaultlsb ?? 20) : (glyph?.leftsidebearing ?? 20)}
                readOnly
                className="h-8 text-xs bg-slate-50 dark:bg-slate-800"
              />
            </div>
            <div className="space-y-2">
              <Label>RSB</Label>
              <Input
                type="number"
                value={glyph?.rightsidebearing === false ? (settings?.defaultrsb ?? 20) : (glyph?.rightsidebearing ?? 20)}
                readOnly
                className="h-8 text-xs bg-slate-50 dark:bg-slate-800"
              />
            </div>
          </div>

          {/* Auto Width Toggle */}
          <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
            <div className={`w-2 h-2 rounded-full ${glyph?.isautowide ? 'bg-green-500' : 'bg-slate-400'}`} />
            Auto Width
          </div>

          {/* Quick Navigation */}
          <div className="space-y-2">
            <Label>Quick Navigate</Label>
            <div className="grid grid-cols-5 gap-1">
              {['0x0041', '0x0042', '0x0043', '0x0044', '0x0045'].map((id) => (
                <Button
                  key={id}
                  variant={selectedGlyphID === id ? 'default' : 'outline'}
                  size="sm"
                  className="h-8 text-xs font-serif"
                  onClick={() => setSelectedGlyph(id)}
                >
                  {hexToChar(id)}
                </Button>
              ))}
            </div>
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}
