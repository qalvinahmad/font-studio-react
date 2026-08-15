import { useUIStore } from '../../stores/ui-store';
import { useProjectStore } from '../../stores/project-store';
import { ScrollArea } from '../ui/scroll-area';
import { Separator } from '../ui/separator';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import GlyphChooser from '../panels/GlyphChooser';
import LayerPanel from '../panels/LayerPanel';
import GuidePanel from '../panels/GuidePanel';
import HistoryPanel from '../panels/HistoryPanel';
import ActionsPanel from '../panels/ActionsPanel';
import AttributesPanel from '../panels/AttributesPanel';
import KernPanel from '../panels/KernPanel';

const pageTitles: Record<string, string> = {
  openproject: 'Open Project',
  glyphedit: 'Glyph Edit',
  components: 'Components',
  ligatures: 'Ligatures',
  kerning: 'Kerning',
  testdrive: 'Test Drive',
  globalactions: 'Global Actions',
  fontsettings: 'Font Settings',
  projectsettings: 'Project Settings',
  importsvg: 'Import SVG',
  exportfont: 'Export Font',
  about: 'About',
};

export function PanelSidebar() {
  const currentPage = useUIStore((s) => s.currentPage);
  const panelVisible = useUIStore((s) => s.panelVisible);
  const selectedGlyphID = useProjectStore((s) => s.selectedGlyphID);
  const project = useProjectStore((s) => s.project);
  const setSelectedGlyph = useProjectStore((s) => s.setSelectedGlyph);

  if (!panelVisible) return null;

  const renderPanelContent = () => {
    switch (currentPage) {
      case 'glyphedit':
        return (
          <>
            <AttributesPanel />
            <Separator className="my-2" />
            <LayerPanel />
            <Separator className="my-2" />
            <GuidePanel />
          </>
        );
      case 'kerning':
        return <KernPanel />;
      case 'components':
      case 'ligatures':
      case 'testdrive':
      case 'globalactions':
      case 'fontsettings':
      case 'projectsettings':
      case 'importsvg':
      case 'exportfont':
      case 'about':
        return <GlyphChooser />;
      default:
        return <GlyphChooser />;
    }
  };

  return (
    <div className="flex h-full w-80 flex-col border-r bg-background">
      {/* Header */}
      <div className="flex h-12 items-center border-b bg-brand px-4">
        <h2 className="text-sm font-medium text-white">{pageTitles[currentPage] || 'Panel'}</h2>
      </div>

      {/* Content */}
      <ScrollArea className="flex-1">
        <div className="p-3">
          {renderPanelContent()}
        </div>
      </ScrollArea>

      {/* Quick glyph nav */}
      {currentPage === 'glyphedit' && (
        <div className="border-t p-2">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Glyph:</span>
            <Input
              value={selectedGlyphID}
              onChange={(e) => setSelectedGlyph(e.target.value)}
              className="h-7 text-xs"
            />
          </div>
        </div>
      )}
    </div>
  );
}
