import { useState } from 'react';
import { useUIStore } from '../stores/ui-store';
import { useProjectStore } from '../stores/project-store';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { ScrollArea } from '../components/ui/scroll-area';
import { generateNewID } from '../engine/functions';

export default function Components() {
  const project = useProjectStore((s) => s.project);
  const setComponent = useProjectStore((s) => s.setComponent);
  const setSelectedGlyph = useUIStore((s) => s.setSelectedGlyph);
  const setCurrentPage = useUIStore((s) => s.setCurrentPage);
  const [newName, setNewName] = useState('');

  const components = project?.components ?? {};

  const handleAddComponent = () => {
    const name = newName.trim() || 'New Component';
    const id = generateNewID(components, name.toLowerCase().replace(/\s+/g, '_'));
    setComponent(id, {
      hex: id,
      name,
      glyphhtml: '',
      isautowide: true,
      glyphwidth: 0,
      leftsidebearing: false,
      rightsidebearing: false,
      ratiolock: false,
      shapes: [],
      usedin: [],
      contextglyphs: '',
    });
    setNewName('');
  };

  const handleEditComponent = (id: string) => {
    setSelectedGlyph(id);
    setCurrentPage('glyphedit');
  };

  const handleDeleteComponent = (id: string) => {
    if (!project) return;
    const copy = { ...project.components };
    delete copy[id];
    useProjectStore.setState({
      project: { ...project, components: copy },
      isSaved: false,
    });
  };

  const componentEntries = Object.entries(components);

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950">
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-6 py-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Components</h2>
            <p className="text-sm text-slate-500">{componentEntries.length} components</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Component name..."
            className="h-9 max-w-xs"
            onKeyDown={(e) => e.key === 'Enter' && handleAddComponent()}
          />
          <Button size="sm" onClick={handleAddComponent}>
            Add Component
          </Button>
        </div>
      </div>

      {/* Component List */}
      <ScrollArea className="flex-1 p-6">
        {componentEntries.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <h3 className="text-slate-900 dark:text-white font-medium mb-1">No components yet</h3>
            <p className="text-sm text-slate-500">Create components to reuse glyph shapes across your font</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {componentEntries.map(([id, comp]) => (
              <Card
                key={id}
                className="group relative p-4 hover:border-violet-300 dark:hover:border-violet-600 transition-colors cursor-pointer"
                onClick={() => handleEditComponent(id)}
              >
                <div className="w-full aspect-square rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 flex items-center justify-center text-2xl text-slate-400 mb-3 group-hover:text-violet-500 transition-colors">
                  <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M14 2v6h6M12 18v-6M9 15l3 3 3-3" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{comp.name || id}</p>
                <p className="text-xs text-slate-500 font-mono truncate">{id}</p>
                <button
                  className="absolute top-2 right-2 w-6 h-6 rounded-md bg-red-50 text-red-500 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center hover:bg-red-100"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteComponent(id);
                  }}
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </Card>
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
