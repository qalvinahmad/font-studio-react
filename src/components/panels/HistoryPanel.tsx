import { useUIStore } from '../../stores/ui-store';
import { useProjectStore } from '../../stores/project-store';
import { useHistoryStore } from '../../stores/history-store';
import { Button } from '../ui/button';
import { ScrollArea } from '../ui/scroll-area';
import { cn } from '../../lib/utils';
import { Undo2, Redo2, Trash2, Clock } from 'lucide-react';

function formatTimestamp(): string {
  const now = new Date();
  const h = now.getHours().toString().padStart(2, '0');
  const m = now.getMinutes().toString().padStart(2, '0');
  const s = now.getSeconds().toString().padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export default function HistoryPanel() {
  const undoStack = useHistoryStore((s) => s.undoStack);
  const redoStack = useHistoryStore((s) => s.redoStack);
  const undo = useHistoryStore((s) => s.undo);
  const redo = useHistoryStore((s) => s.redo);
  const clear = useHistoryStore((s) => s.clear);
  const canUndo = useHistoryStore((s) => s.canUndo);
  const canRedo = useHistoryStore((s) => s.canRedo);

  const project = useProjectStore((s) => s.project);
  const setProject = useProjectStore((s) => s.setProject);

  const handleUndo = () => {
    if (!project || !canUndo()) return;
    const restored = undo(project);
    if (restored) setProject(restored);
  };

  const handleRedo = () => {
    if (!project || !canRedo()) return;
    const restored = redo(project);
    if (restored) setProject(restored);
  };

  const totalEntries = undoStack.length + redoStack.length;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">
          {totalEntries} action{totalEntries !== 1 ? 's' : ''}
        </span>
        <div className="flex gap-1">
          <Button
            variant="outline"
            size="sm"
            className="h-7 w-7 p-0"
            onClick={handleUndo}
            disabled={!canUndo()}
          >
            <Undo2 className="h-3 w-3" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-7 w-7 p-0"
            onClick={handleRedo}
            disabled={!canRedo()}
          >
            <Redo2 className="h-3 w-3" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-7 w-7 p-0"
            onClick={clear}
            disabled={totalEntries === 0}
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      </div>

      <ScrollArea className="h-[350px]">
        <div className="flex flex-col gap-0.5">
          {totalEntries === 0 && (
            <div className="py-8 text-center text-xs text-muted-foreground">
              No history yet. Actions will appear here.
            </div>
          )}

          {undoStack.map((_, index) => {
            const reversedIndex = undoStack.length - 1 - index;
            return (
              <button
                key={`undo-${reversedIndex}`}
                onClick={() => {
                  if (!project) return;
                  let restored = project;
                  const stepsBack = undoStack.length - reversedIndex;
                  for (let i = 0; i < stepsBack; i++) {
                    const r = undo(restored);
                    if (r) restored = r;
                    else break;
                  }
                  setProject(restored);
                }}
                className={cn(
                  'flex items-center gap-2 rounded px-2 py-1.5 text-left transition-colors',
                  'hover:bg-accent',
                  index === undoStack.length - 1
                    ? 'bg-primary/10 border border-primary/30'
                    : 'border border-transparent',
                )}
              >
                <Clock className="h-3 w-3 shrink-0 text-muted-foreground" />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-medium truncate">
                    State {reversedIndex + 1}
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    Undo stack position {reversedIndex + 1}/{undoStack.length}
                  </div>
                </div>
                <Undo2 className="h-3 w-3 shrink-0 text-muted-foreground" />
              </button>
            );
          })}

          {redoStack.length > 0 && undoStack.length > 0 && (
            <div className="my-1 border-t border-border" />
          )}

          {redoStack.map((_, index) => {
            const stackIndex = undoStack.length + index;
            return (
              <button
                key={`redo-${index}`}
                onClick={() => {
                  if (!project) return;
                  let restored = project;
                  for (let i = 0; i <= index; i++) {
                    const r = redo(restored);
                    if (r) restored = r;
                    else break;
                  }
                  setProject(restored);
                }}
                className="flex items-center gap-2 rounded px-2 py-1.5 text-left transition-colors hover:bg-accent border border-transparent opacity-60"
              >
                <Clock className="h-3 w-3 shrink-0 text-muted-foreground" />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-medium truncate">
                    Redo {index + 1}
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    Available for redo
                  </div>
                </div>
                <Redo2 className="h-3 w-3 shrink-0 text-muted-foreground" />
              </button>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}
