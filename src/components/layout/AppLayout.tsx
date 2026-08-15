import { NavSidebar } from './NavSidebar';
import { PanelSidebar } from './PanelSidebar';
import { FontCanvas } from '../canvas/FontCanvas';
import { TopBar } from './TopBar';
import { StatusBar } from './StatusBar';
import { DialogManager } from './DialogManager';

export function AppLayout() {
  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-background">
      <TopBar />
      <div className="flex flex-1 overflow-hidden">
        <NavSidebar />
        <PanelSidebar />
        <FontCanvas />
      </div>
      <StatusBar />
      <DialogManager />
    </div>
  );
}
