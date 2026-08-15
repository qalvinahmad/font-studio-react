import { useState } from 'react';
import { useUIStore } from '../stores/ui-store';
import { useProjectStore } from '../stores/project-store';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { ScrollArea } from '../components/ui/scroll-area';
import { generateNewID } from '../engine/functions';

export default function Ligatures() {
  const project = useProjectStore((s) => s.project);
  const setLigature = useProjectStore((s) => s.setLigature);
  const setSelectedGlyph = useUIStore((s) => s.setSelectedGlyph);
  const setCurrentPage = useUIStore((s) => s.setCurrentPage);
  const [newChars, setNewChars] = useState('');

  const ligatures = project?.ligatures ?? {};

  const handleAddLigature = () => {
    const chars = newChars.trim();
    if (!chars) return;

    const hex = chars
      .split('')
      .map((c) => c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0'))
      .join('0x');

    const id = `0x${hex}`;
    setLigature(id, {
      hex: id,
      name: chars,
      glyphhtml: chars,
      isautowide: true,
      glyphwidth: 0,
      leftsidebearing: false,
      rightsidebearing: false,
      ratiolock: false,
      shapes: [],
      usedin: [],
      contextglyphs: '',
    });
    setNewChars('');
  };

  const handleEditLigature = (id: string) => {
    setSelectedGlyph(id);
    setCurrentPage('glyphedit');
  };

  const handleDeleteLigature = (id: string) => {
    if (!project) return;
    const copy = { ...project.ligatures };
    delete copy[id];
    useProjectStore.setState({
      project: { ...project, ligatures: copy },
      isSaved: false,
    });
  };

  const ligatureEntries = Object.entries(ligatures);

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950">
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-6 py-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Ligatures</h2>
            <p className="text-sm text-slate-500">{ligatureEntries.length} ligatures</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Input
            value={newChars}
            onChange={(e) => setNewChars(e.target.value)}
            placeholder="Character sequence (e.g. fi, fl, ff)"
            className="h-9 max-w-xs"
            onKeyDown={(e) => e.key === 'Enter' && handleAddLigature()}
          />
          <Button size="sm" onClick={handleAddLigature}>
            Add Ligature
          </Button>
        </div>
      </div>

      {/* Ligature List */}
      <ScrollArea className="flex-1 p-6">
        {ligatureEntries.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <h3 className="text-slate-900 dark:text-white font-medium mb-1">No ligatures yet</h3>
            <p className="text-sm text-slate-500">Add ligatures for character combinations like fi, fl, ffi</p>
          </div>
        ) : (
          <div className="space-y-2">
            {ligatureEntries.map(([id, lig]) => (
              <Card
                key={id}
                className="group flex items-center gap-4 p-4 hover:border-violet-300 dark:hover:border-violet-600 transition-colors"
              >
                {/* Preview */}
                <div className="w-16 h-16 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 flex items-center justify-center text-2xl font-serif text-slate-900 dark:text-white shrink-0">
                  {lig.name || id}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-slate-900 dark:text-white">{lig.name || 'Unnamed'}</span>
                    <Badge variant="secondary" className="text-xs font-mono">{id}</Badge>
                  </div>
                  <p className="text-xs text-slate-500">
                    {lig.shapes.length} shape{lig.shapes.length !== 1 ? 's' : ''}
                  </p>
                </div>

                {/* Actions */}
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 px-2"
                    onClick={() => handleEditLigature(id)}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 px-2 text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
                    onClick={() => handleDeleteLigature(id)}
                  >
                    Delete
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
