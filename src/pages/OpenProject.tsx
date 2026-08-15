import { useRef } from 'react';
import { useUIStore } from '../stores/ui-store';
import { useProjectStore } from '../stores/project-store';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';

export default function OpenProject() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const setCurrentPage = useUIStore((s) => s.setCurrentPage);
  const newProject = useProjectStore((s) => s.newProject);
  const setProject = useProjectStore((s) => s.setProject);

  const handleNewProject = () => {
    newProject();
    setCurrentPage('glyphedit');
  };

  const handleOpenFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result as string);
        setProject(data);
        setCurrentPage('glyphedit');
      } catch {
        alert('Invalid project file. Please select a valid .glyphr file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex flex-col items-center justify-center p-8">
      <div className="w-full max-w-2xl space-y-8">
        {/* Logo / Title */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 shadow-lg shadow-violet-500/25 mb-2">
            <svg className="w-10 h-10 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M4 7V4h16v3M9 20h6M12 4v16" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <h1 className="text-4xl font-bold text-white tracking-tight">Font Studio</h1>
          <p className="text-slate-400 text-sm">Professional font design tool</p>
        </div>

        {/* Action Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button onClick={handleNewProject}>
            <Card className="group p-6 bg-slate-800/50 border-slate-700/50 hover:border-violet-500/50 hover:bg-slate-800/80 transition-all duration-200 cursor-pointer text-left">
              <div className="w-10 h-10 rounded-lg bg-violet-500/10 flex items-center justify-center mb-4 group-hover:bg-violet-500/20 transition-colors">
                <svg className="w-5 h-5 text-violet-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 5v14M5 12h14" strokeLinecap="round" />
                </svg>
              </div>
              <h3 className="text-white font-semibold mb-1">New Project</h3>
              <p className="text-slate-400 text-sm">Start a new font from scratch with default settings</p>
            </Card>
          </button>

          <button onClick={() => fileInputRef.current?.click()}>
            <Card className="group p-6 bg-slate-800/50 border-slate-700/50 hover:border-indigo-500/50 hover:bg-slate-800/80 transition-all duration-200 cursor-pointer text-left">
              <div className="w-10 h-10 rounded-lg bg-indigo-500/10 flex items-center justify-center mb-4 group-hover:bg-indigo-500/20 transition-colors">
                <svg className="w-5 h-5 text-indigo-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <h3 className="text-white font-semibold mb-1">Open Project</h3>
              <p className="text-slate-400 text-sm">Open an existing .glyphr project file</p>
            </Card>
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".glyphr,.txt"
          className="hidden"
          onChange={handleOpenFile}
        />

        {/* Recent Projects */}
        <Card className="p-6 bg-slate-800/50 border-slate-700/50">
          <h3 className="text-sm font-medium text-slate-300 mb-4">Recent Projects</h3>
          <p className="text-slate-500 text-sm text-center py-6">No recent projects yet</p>
        </Card>

        {/* Footer */}
        <div className="text-center space-y-1">
          <p className="text-slate-600 text-xs">Font Studio v2.0</p>
          <p className="text-slate-700 text-xs">Based on Glyphr Studio</p>
        </div>
      </div>
    </div>
  );
}
