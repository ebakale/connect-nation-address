// The staff top bar's search: Ctrl+K (⌘K) or the search button opens it.
// Finds menu sections, addresses, and orders, pickups and incidents of the
// areas the person works in (see useStaffSearch). Choosing a record opens it in
// its side panel.
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, Loader2, MapPin, Package, Search, Truck, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { useStaffMenu } from '@/hooks/useStaffMenu';
import { MIN_SEARCH_LENGTH, useStaffSearch, type StaffSearchKind, type StaffSearchResult } from '@/hooks/useStaffSearch';

const KIND_ORDER: StaffSearchKind[] = ['incident', 'order', 'pickup', 'address'];
const KIND_ICON: Record<StaffSearchKind, LucideIcon> = { incident: AlertTriangle, order: Package, pickup: Truck, address: MapPin };
const KIND_LABEL: Record<StaffSearchKind, string> = {
  incident: 'staffSearch.incidents',
  order: 'staffSearch.orders',
  pickup: 'staffSearch.pickups',
  address: 'staffSearch.addresses',
};

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

export const StaffSearch = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const areas = useStaffMenu();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const { results, loading } = useStaffSearch(text, areas);

  // Ctrl+K / ⌘K from anywhere in the staff layout
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((wasOpen) => !wasOpen);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Start afresh each time
  useEffect(() => {
    if (!open) setText('');
  }, [open]);

  const pages = useMemo(() => {
    const needle = text.trim().toLowerCase();
    const seen = new Set<string>();
    return areas
      // "My work" is its own area: no need to name it twice
      .flatMap((area) => area.items.map((item) => ({ ...item, area: area.key === 'work' ? '' : t(area.label), name: t(item.label) })))
      .filter((item) => {
        if (seen.has(item.id)) return false;
        seen.add(item.id);
        return !needle || item.name.toLowerCase().includes(needle) || item.area.toLowerCase().includes(needle);
      })
      .slice(0, needle ? 6 : 8);
  }, [areas, t, text]);

  const groups = KIND_ORDER
    .map((kind) => ({ kind, items: results.filter((r) => r.kind === kind) }))
    .filter((g) => g.items.length > 0);

  const go = (to: string) => {
    setOpen(false);
    navigate(to);
  };

  const searchingRecords = text.trim().length >= MIN_SEARCH_LENGTH;
  const nothing = !loading && pages.length === 0 && groups.length === 0;

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className="h-8 gap-2 px-2 text-muted-foreground sm:w-56 sm:justify-start sm:px-3"
        aria-label={t('staffSearch.open')}
        aria-keyshortcuts={isMac ? 'Meta+K' : 'Control+K'}
      >
        <Search className="h-4 w-4" aria-hidden="true" />
        <span className="hidden flex-1 text-left text-xs sm:inline">{t('staffSearch.button')}</span>
        <kbd className="hidden rounded border bg-muted px-1.5 font-mono text-[10px] font-medium lg:inline">
          {isMac ? '⌘K' : 'Ctrl K'}
        </kbd>
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="top-[12%] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-xl">
          <DialogTitle className="sr-only">{t('staffSearch.open')}</DialogTitle>
          {/* The records are already matched by the database */}
          <Command shouldFilter={false} className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground [&_[cmdk-item]]:px-2 [&_[cmdk-item]]:py-2.5">
            <CommandInput value={text} onValueChange={setText} placeholder={t('staffSearch.placeholder')} />
            <CommandList className="max-h-[60vh]">
              {pages.length > 0 && (
                <CommandGroup heading={t('staffSearch.goTo')}>
                  {pages.map((item) => {
                    const Icon = item.icon;
                    return (
                      <CommandItem key={item.id} value={`page:${item.id}`} onSelect={() => go(item.to)}>
                        <Icon className="mr-2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                        <span className="flex-1 truncate">{item.name}</span>
                        {item.area && <span className="ml-2 text-xs text-muted-foreground">{item.area}</span>}
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
              )}

              {groups.map(({ kind, items }) => (
                <CommandGroup key={kind} heading={t(KIND_LABEL[kind])}>
                  {items.map((result: StaffSearchResult) => {
                    const Icon = KIND_ICON[kind];
                    return (
                      <CommandItem key={`${kind}:${result.id}`} value={`${kind}:${result.id}`} onSelect={() => go(result.to)}>
                        <Icon className="mr-2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                        <span className="font-mono text-sm">{result.title}</span>
                        {result.detail && <span className="ml-2 truncate text-xs text-muted-foreground">{result.detail}</span>}
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
              ))}

              {loading && (
                <div className="flex items-center justify-center gap-2 py-4 text-sm text-muted-foreground" role="status">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  {t('staffSearch.searching')}
                </div>
              )}
              {nothing && <CommandEmpty>{t('staffSearch.noResults')}</CommandEmpty>}
              {!searchingRecords && (
                <p className="px-4 py-3 text-xs text-muted-foreground">{t('staffSearch.hint', { shortcut: isMac ? '⌘K' : 'Ctrl+K' })}</p>
              )}
            </CommandList>
          </Command>
        </DialogContent>
      </Dialog>
    </>
  );
};
