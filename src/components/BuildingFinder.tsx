import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Loader2, MapPin, Plus, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { formatPlace, type AddressPlace } from '@/lib/addressPlace';
import type { Database } from '@/integrations/supabase/types';

export type FoundBuilding = Database['public']['Functions']['search_addresses_safely']['Returns'][number];

interface BuildingFinderProps {
  onSelect: (building: FoundBuilding) => void;
  /** What to do when the building has no code yet. Always offered, also under results */
  onNotListed: () => void;
  notListedLabel: string;
}

/** Finds a registered building by its code (full or short), town, street or name */
export const BuildingFinder = ({ onSelect, onNotListed, notListedLabel }: BuildingFinderProps) => {
  const { t } = useTranslation(['address', 'common']);
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<FoundBuilding[] | 'failed' | null>(null);

  const search = async () => {
    if (query.trim().length < 2 || searching) return;
    setSearching(true);
    // Reads codes and words, and finds a private address only by its exact code
    const { data, error } = await supabase.rpc('search_addresses_safely', { search_query: query.trim() });
    if (error) console.error('Address search failed:', error);
    setResults(error ? 'failed' : (data ?? []).filter((a) => a.verified));
    setSearching(false);
  };

  return (
    <div className="space-y-4" data-testid="building-finder">
      <div className="space-y-2">
        <Label htmlFor="building-search">{t('address:finder.label')}</Label>
        <div className="flex gap-2">
          <Input id="building-search" value={query} placeholder={t('address:finder.placeholder')} autoComplete="off"
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); search(); } }} />
          <Button type="button" onClick={search} disabled={query.trim().length < 2 || searching} aria-label={t('common:search')}>
            {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">{t('address:finder.hint')}</p>
      </div>

      <div aria-live="polite" className="space-y-2">
        {results === 'failed' && <p className="text-sm text-destructive">{t('address:finder.failed')}</p>}
        {Array.isArray(results) && results.length === 0 && <p className="text-sm text-muted-foreground">{t('address:finder.none')}</p>}
        {Array.isArray(results) && results.length > 0 && (
          <ul className="max-h-[300px] space-y-2 overflow-y-auto">
            {results.map((building) => (
              <li key={building.uac}>
                <button type="button" onClick={() => onSelect(building)}
                  className="flex w-full items-start gap-2 rounded-md border border-border p-3 text-left transition-colors hover:border-primary hover:bg-accent/50">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <BuildingLine building={building} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Button type="button" variant="outline" className="h-auto w-full whitespace-normal py-3" onClick={onNotListed}>
        <Plus className="mr-2 h-4 w-4 shrink-0" />{notListedLabel}
      </Button>
    </div>
  );
};

/** A registered building in three short lines: place, town, code */
export const BuildingLine = ({ building }: { building: AddressPlace & Pick<FoundBuilding, 'uac' | 'city' | 'region'> & { building?: string | null } }) => (
  <span className="min-w-0 flex-1 text-sm">
    <span className="block font-medium">{[building.building, formatPlace(building)].filter(Boolean).join(', ')}</span>
    <span className="block text-xs text-muted-foreground">{building.city}, {building.region}</span>
    <span className="block break-all font-mono text-xs text-muted-foreground">{building.uac}</span>
  </span>
);
