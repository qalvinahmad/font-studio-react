import { useUIStore } from '../../stores/ui-store';
import { useProjectStore } from '../../stores/project-store';

export function StatusBar() {
  const zoom = useUIStore((s) => s.zoom);
  const selectedGlyphID = useProjectStore((s) => s.selectedGlyphID);
  const isDirty = useProjectStore((s) => s.isDirty);
  const project = useProjectStore((s) => s.project);

  const projectName = project?.projectsettings?.name || 'Untitled';

  return (
    <div className="flex h-6 items-center justify-between border-t bg-muted/50 px-3 text-xs text-muted-foreground">
      <div className="flex items-center gap-4">
        <span>{projectName}</span>
        <span className="text-muted-foreground/60">|</span>
        <span>Glyph: {selectedGlyphID}</span>
      </div>
      <div className="flex items-center gap-4">
        <span>{Math.round(zoom * 100)}%</span>
        <span className={isDirty ? 'text-orange-500' : 'text-green-500'}>
          {isDirty ? 'Modified' : 'Saved'}
        </span>
      </div>
    </div>
  );
}
