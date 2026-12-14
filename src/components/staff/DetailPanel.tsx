// One record's details, in a panel on the right instead of a pop-up.
// In the staff layout on wide screens it is docked: the page moves over to make
// room and the list stays usable, so another row can be opened without closing
// first. Elsewhere (smaller screens, the citizen app) it covers the page.
// Open it from the page address with useDetailParam.
import { createContext, useContext, useEffect, type ReactNode } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { cn } from '@/lib/utils';

/** Wide enough to dock the panel beside the list (Tailwind's xl) */
const DOCKED_QUERY = '(min-width: 1280px)';

/** Set by the staff layout, whose page makes room for a docked panel */
const DockContext = createContext(false);
export const DetailPanelDockProvider = ({ children }: { children: ReactNode }) => (
  <DockContext.Provider value>{children}</DockContext.Provider>
);

interface DetailPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The record's name or number */
  title: ReactNode;
  /** Status badges and the like, shown beside the title */
  badges?: ReactNode;
  /** Actions, kept in view at the bottom */
  footer?: ReactNode;
  children: ReactNode;
}

export const DetailPanel = ({ open, onOpenChange, title, badges, footer, children }: DetailPanelProps) => {
  const { t } = useTranslation();
  const wide = useMediaQuery(DOCKED_QUERY);
  const docked = useContext(DockContext) && wide;

  // Makes room for the docked panel (see "detail panel" in index.css)
  useEffect(() => {
    if (!open || !docked) return;
    document.body.dataset.detailPanel = '';
    return () => { delete document.body.dataset.detailPanel; };
  }, [open, docked]);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange} modal={!docked}>
      <DialogPrimitive.Portal>
        {!docked && (
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/60 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        )}
        <DialogPrimitive.Content
          // Docked, clicks on the page (e.g. another row) must not close the panel
          onInteractOutside={docked ? (event) => event.preventDefault() : undefined}
          className={cn(
            'fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-border bg-background shadow-xl sm:max-w-xl',
            docked && 'w-[var(--detail-panel-width)] max-w-none shadow-md sm:max-w-none',
            'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right',
          )}
        >
          <header className="flex items-start gap-3 border-b border-border px-5 py-4">
            <div className="min-w-0 flex-1 space-y-2">
              <DialogPrimitive.Title className="break-words text-lg font-semibold">{title}</DialogPrimitive.Title>
              {badges && <div className="flex flex-wrap items-center gap-2">{badges}</div>}
            </div>
            <DialogPrimitive.Close
              className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={t('buttons.close', 'Close')}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </DialogPrimitive.Close>
          </header>
          {/* Without a description Radix warns; the title says what this is */}
          <DialogPrimitive.Description className="sr-only">{title}</DialogPrimitive.Description>
          <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
          {footer && <footer className="border-t border-border bg-background px-5 py-4">{footer}</footer>}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};
