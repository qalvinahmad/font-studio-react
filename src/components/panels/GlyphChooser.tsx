import { useState, useMemo } from 'react';
import { useUIStore } from '../../stores/ui-store';
import { useProjectStore } from '../../stores/project-store';
import { Input } from '../ui/input';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../ui/tabs';
import { ScrollArea } from '../ui/scroll-area';
import { cn } from '../../lib/utils';

interface GlyphRange {
  label: string;
  value: string;
  begin: number;
  end: number;
}

const UNICODE_RANGES: GlyphRange[] = [
  { label: 'Basic Latin', value: 'basiclatin', begin: 0x0020, end: 0x007e },
  { label: 'Latin Suppl.', value: 'latinsupplement', begin: 0x00a0, end: 0x00ff },
  { label: 'Latin Ext-A', value: 'latinextendeda', begin: 0x0100, end: 0x017f },
  { label: 'Latin Ext-B', value: 'latinextendedb', begin: 0x0180, end: 0x024f },
  { label: 'Greek/Cyrillic', value: 'greekcyrillic', begin: 0x0370, end: 0x052f },
  { label: 'Punctuation', value: 'punctuation', begin: 0x2000, end: 0x206f },
  { label: 'Currency', value: 'currency', begin: 0x20a0, end: 0x20cf },
  { label: 'Arrows', value: 'arrows', begin: 0x2190, end: 0x21ff },
  { label: 'Math', value: 'math', begin: 0x2200, end: 0x22ff },
];

function hexToChar(hex: string): string {
  try {
    const code = parseInt(hex, 16);
    if (isNaN(code)) return '';
    return String.fromCodePoint(code);
  } catch {
    return '';
  }
}

function decToHex(dec: number): string {
  return '0x' + dec.toString(16).toUpperCase().padStart(4, '0');
}

function isGlyphDrawn(glyphs: Record<string, unknown>, hex: string): boolean {
  const g = glyphs[hex] as { shapes?: unknown[] } | undefined;
  return !!g && Array.isArray(g.shapes) && g.shapes.length > 0;
}

export default function GlyphChooser() {
  const selectedGlyphID = useUIStore((s) => s.selectedGlyphID);
  const setSelectedGlyph = useUIStore((s) => s.setSelectedGlyph);
  const project = useProjectStore((s) => s.project);

  const [search, setSearch] = useState('');
  const [activeRange, setActiveRange] = useState('basiclatin');

  const glyphrange = project?.projectsettings?.glyphrange;
  const glyphs = project?.glyphs ?? {};

  const enabledRanges = useMemo(() => {
    if (!glyphrange) return UNICODE_RANGES.filter((r) => r.value === 'basiclatin');
    return UNICODE_RANGES.filter((r) => {
      const key = r.value as keyof typeof glyphrange;
      if (key === 'custom' || key === 'filternoncharpoints') return false;
      return (glyphrange as Record<string, boolean>)[key];
    });
  }, [glyphrange]);

  const currentRange = enabledRanges.find((r) => r.value === activeRange) ?? enabledRanges[0];

  const glyphsForRange = useMemo(() => {
    if (!currentRange) return [];
    const result: { hex: string; char: string }[] = [];
    for (let i = currentRange.begin; i <= currentRange.end; i++) {
      const hex = decToHex(i);
      const char = hexToChar(hex);
      if (char) {
        result.push({ hex, char });
      }
    }
    return result;
  }, [currentRange]);

  const filteredGlyphs = useMemo(() => {
    if (!search.trim()) return glyphsForRange;
    const q = search.toLowerCase();
    return glyphsForRange.filter(
      (g) =>
        g.char.toLowerCase().includes(q) ||
        g.hex.toLowerCase().includes(q),
    );
  }, [glyphsForRange, search]);

  return (
    <div className="flex flex-col gap-3">
      <Input
        placeholder="Search glyph..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="h-8 text-xs"
      />

      {enabledRanges.length > 1 && (
        <Tabs value={activeRange} onValueChange={setActiveRange}>
          <TabsList className="w-full flex-wrap h-auto gap-1 bg-muted/50">
            {enabledRanges.map((range) => (
              <TabsTrigger
                key={range.value}
                value={range.value}
                className="text-[10px] px-2 py-1 h-auto"
              >
                {range.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      )}

      <ScrollArea className="h-[400px]">
        <div className="grid grid-cols-6 gap-1">
          {filteredGlyphs.map((g) => {
            const isSelected = g.hex === selectedGlyphID;
            const drawn = isGlyphDrawn(glyphs, g.hex);

            return (
              <button
                key={g.hex}
                onClick={() => setSelectedGlyph(g.hex)}
                title={`${g.hex}\n${g.char}`}
                className={cn(
                  'relative flex flex-col items-center justify-center rounded border p-1 transition-colors',
                  'hover:bg-accent/80',
                  isSelected
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border bg-background',
                  drawn && 'ring-1 ring-primary/30',
                )}
              >
                <span className="text-base leading-none">{g.char}</span>
                <span className="text-[8px] text-muted-foreground leading-none mt-0.5">
                  {g.hex.replace('0x', '')}
                </span>
                {drawn && (
                  <span className="absolute top-0.5 right-0.5 h-1.5 w-1.5 rounded-full bg-primary" />
                )}
              </button>
            );
          })}
        </div>
      </ScrollArea>

      <div className="text-[10px] text-muted-foreground text-center">
        {filteredGlyphs.length} glyphs
        {search && ` (filtered from ${glyphsForRange.length})`}
      </div>
    </div>
  );
}
