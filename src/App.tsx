import { useEffect } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { DialogManager } from '@/components/layout/DialogManager';
import { useUIStore } from '@/stores/ui-store';
import { useProjectStore } from '@/stores/project-store';
import { GlyphrProject } from '@/engine/project';

export default function App() {
  const { darkMode } = useUIStore();
  const { project, setProject } = useProjectStore();

  useEffect(() => {
    if (!project) {
      setProject(new GlyphrProject());
    }
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  return (
    <div className="h-screen w-screen overflow-hidden bg-background text-foreground">
      <AppLayout />
      <DialogManager />
    </div>
  );
}
