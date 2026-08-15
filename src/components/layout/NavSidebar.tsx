import { useUIStore, type PageID } from '../../stores/ui-store';
import { cn } from '../../lib/utils';
import {
  FolderOpen,
  Edit3,
  Layers,
  Link2,
  Type,
  Play,
  Zap,
  Settings,
  FileCode,
  Download,
  Info,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

const navItems: { id: PageID; icon: React.ElementType; label: string }[] = [
  { id: 'openproject', icon: FolderOpen, label: 'Open Project' },
  { id: 'glyphedit', icon: Edit3, label: 'Glyph Edit' },
  { id: 'components', icon: Layers, label: 'Components' },
  { id: 'ligatures', icon: Link2, label: 'Ligatures' },
  { id: 'kerning', icon: Type, label: 'Kerning' },
  { id: 'testdrive', icon: Play, label: 'Test Drive' },
  { id: 'globalactions', icon: Zap, label: 'Global Actions' },
  { id: 'fontsettings', icon: Settings, label: 'Font Settings' },
  { id: 'projectsettings', icon: Settings, label: 'Project Settings' },
  { id: 'importsvg', icon: FileCode, label: 'Import SVG' },
  { id: 'exportfont', icon: Download, label: 'Export Font' },
  { id: 'about', icon: Info, label: 'About' },
];

export function NavSidebar() {
  const currentPage = useUIStore((s) => s.currentPage);
  const setCurrentPage = useUIStore((s) => s.setCurrentPage);
  const panelVisible = useUIStore((s) => s.panelVisible);
  const togglePanel = useUIStore((s) => s.togglePanel);

  return (
    <div className="flex h-full w-16 flex-col items-center border-r bg-muted/30 py-2">
      {/* Toggle panel button */}
      <button
        onClick={togglePanel}
        className="mb-2 flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground"
        title={panelVisible ? 'Hide Panel' : 'Show Panel'}
      >
        {panelVisible ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
      </button>

      <div className="mb-2 h-px w-8 bg-border" />

      {/* Navigation items */}
      <nav className="flex flex-1 flex-col items-center gap-1">
        {navItems.map((item) => {
          const isActive = currentPage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentPage(item.id)}
              className={cn(
                'group flex h-10 w-10 flex-col items-center justify-center rounded-lg transition-all',
                isActive
                  ? 'bg-brand text-white shadow-md'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
              )}
              title={item.label}
            >
              <item.icon className="h-4 w-4" />
              <span className="mt-0.5 text-[9px] leading-none">{item.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
