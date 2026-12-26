// Small building blocks shared by the citizen app's tabs (./CitizenApp.tsx).
import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, User, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import type { CitizenAddress } from '@/types/car';
import type { MapAddress } from './helpers';

/** What the shell shares with every tab. */
export interface CitizenAppContext {
  isAuthenticated: boolean;
  userId?: string;
  userName: string;
  email?: string;
  primaryAddress: CitizenAddress | null;
  secondaryAddresses: CitizenAddress[];
  addressHistory: CitizenAddress[];
  refetchAddresses: () => void;
  /** Find an address, or straight to the request for a building with no code */
  openAddressFlow: () => void;
  requestNewAddress: () => void;
  openPreferences: () => void;
  showOnMap: (address: MapAddress) => void;
  signOut: () => void;
}

export const SectionTitle = ({ children }: { children: React.ReactNode }) => (
  <h2 className="px-1 text-sm font-semibold text-muted-foreground">{children}</h2>
);

interface RowProps {
  icon: LucideIcon;
  title: string;
  hint?: string;
  to?: string;
  onClick?: () => void;
  disabled?: boolean;
}

/** A tappable row: a link when `to` is given, a button otherwise. */
export const ActionRow = ({ icon: Icon, title, hint, to, onClick, disabled }: RowProps) => {
  const body = (
    <>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1 text-left">
        <span className="block text-sm font-semibold">{title}</span>
        {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    </>
  );
  const className =
    'flex min-h-[64px] w-full items-center gap-3 rounded-md border border-border bg-card p-3 transition-colors hover:bg-muted/40 disabled:opacity-50';
  return to ? (
    <Link to={to} className={className}>{body}</Link>
  ) : (
    <button type="button" onClick={onClick} disabled={disabled} className={className}>{body}</button>
  );
};

export const SignInCard = () => {
  const { t } = useTranslation();
  return (
    <Card className="border-primary/20 bg-primary/5">
      <CardContent className="space-y-3 py-6 text-center">
        <User className="mx-auto h-8 w-8 text-primary" aria-hidden="true" />
        <p className="font-semibold">{t('citizenApp.signInTitle')}</p>
        <p className="text-sm text-muted-foreground">{t('citizenApp.signInBody')}</p>
        <Button asChild className="min-h-[44px]">
          <Link to="/auth">{t('citizenApp.signIn')}</Link>
        </Button>
      </CardContent>
    </Card>
  );
};
