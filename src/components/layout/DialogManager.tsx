import { useEffect } from 'react';
import { useUIStore } from '../../stores/ui-store';
import { Button } from '../ui/button';
import { X, CheckCircle, AlertCircle } from 'lucide-react';

export function DialogManager() {
  const dialogOpen = useUIStore((s) => s.dialogOpen);
  const dialogContent = useUIStore((s) => s.dialogContent);
  const closeDialog = useUIStore((s) => s.closeDialog);
  const toastVisible = useUIStore((s) => s.toastVisible);
  const toastMessage = useUIStore((s) => s.toastMessage);
  const toastVariant = useUIStore((s) => s.toastVariant);

  // Close dialog on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && dialogOpen) {
        closeDialog();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [dialogOpen, closeDialog]);

  return (
    <>
      {/* Dialog Overlay */}
      {dialogOpen && (
        <div className="fixed inset-0 z-[1002] flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={closeDialog}
          />
          <div className="relative z-10 max-h-[80vh] w-full max-w-lg overflow-auto rounded-xl border bg-background p-6 shadow-2xl">
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-2 top-2 h-8 w-8"
              onClick={closeDialog}
            >
              <X className="h-4 w-4" />
            </Button>
            {dialogContent}
          </div>
        </div>
      )}

      {/* Toast */}
      {toastVisible && (
        <div className="fixed right-4 top-4 z-[1010] animate-in slide-in-from-right-full">
          <div
            className={`flex items-center gap-2 rounded-lg border px-4 py-3 shadow-lg ${
              toastVariant === 'success'
                ? 'border-green-200 bg-green-50 text-green-800'
                : toastVariant === 'destructive'
                  ? 'border-red-200 bg-red-50 text-red-800'
                  : 'border-border bg-background text-foreground'
            }`}
          >
            {toastVariant === 'success' && <CheckCircle className="h-4 w-4" />}
            {toastVariant === 'destructive' && <AlertCircle className="h-4 w-4" />}
            <span className="text-sm">{toastMessage}</span>
          </div>
        </div>
      )}
    </>
  );
}
