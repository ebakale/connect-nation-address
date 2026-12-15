// The first-time tour of ConEG Work. Its steps come from the person's own menu
// (src/lib/staffMenu.ts), so every role gets a tour that matches what they see and
// never points at a page they cannot open. It opens by itself once, on My work (where
// staff land after signing in), never over a working screen such as Dispatch; and again
// from "Show the tour again" (event 'show-onboarding').
import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/hooks/useAuth';
import { useStaffMenuState } from '@/hooks/useStaffMenu';
import { hasStaffWork } from '@/lib/staffMenu';
import { buildTourSteps } from '@/lib/tour';
import { cn } from '@/lib/utils';

export const OnboardingWalkthrough = () => {
  const { user } = useAuth();
  const { areas, ready } = useStaffMenuState();
  const { t } = useTranslation('common');
  const navigate = useNavigate();
  const onHome = useLocation().pathname === '/work';
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState(0);

  const steps = useMemo(() => buildTourSteps(areas, t), [areas, t]);
  const storageKey = user ? `onboarding_completed_${user.id}` : null;
  const isStaff = ready && hasStaffWork(areas);

  // First visit to My work: open once the menu is known, so the tour matches it
  useEffect(() => {
    if (!onHome || !isStaff || !storageKey || localStorage.getItem(storageKey)) return;
    const timer = setTimeout(() => setOpen(true), 800);
    return () => clearTimeout(timer);
  }, [onHome, isStaff, storageKey]);

  useEffect(() => {
    const again = () => {
      setCurrent(0);
      setOpen(true);
    };
    window.addEventListener('show-onboarding', again);
    return () => window.removeEventListener('show-onboarding', again);
  }, []);

  if (!isStaff) return null;

  const finish = () => {
    if (storageKey) localStorage.setItem(storageKey, 'true');
    setOpen(false);
    setCurrent(0);
  };
  const step = steps[Math.min(current, steps.length - 1)];
  const isLast = current >= steps.length - 1;
  const StepIcon = step.icon;

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) finish(); }}>
      <DialogContent className="sm:max-w-md" data-testid="tour">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <Badge variant="secondary" className="text-xs" aria-label={t('tour.stepOf', { current: current + 1, total: steps.length })}>
              {current + 1} / {steps.length}
            </Badge>
            <Button variant="ghost" size="sm" onClick={finish} className="text-xs text-muted-foreground">
              {t('tour.skip')}
            </Button>
          </div>
          <div className="mt-3 h-1.5 w-full rounded-full bg-muted" aria-hidden="true">
            <div className="h-1.5 rounded-full bg-primary transition-all duration-300" style={{ width: `${((current + 1) / steps.length) * 100}%` }} />
          </div>
        </DialogHeader>

        <div className="flex flex-col items-center space-y-4 py-6 text-center">
          <div className={cn('flex h-16 w-16 items-center justify-center rounded-md', current === 0 ? 'bg-gradient-to-br from-primary/20 to-primary/5' : 'bg-primary/10')}>
            <StepIcon className="h-8 w-8 text-primary" aria-hidden="true" />
          </div>
          <DialogTitle className="text-xl">{step.title}</DialogTitle>
          <DialogDescription className="max-w-xs text-sm">{step.text}</DialogDescription>
          {step.items && step.items.length > 0 && (
            <p className="max-w-xs text-xs text-muted-foreground">{t('tour.inMenu', { items: step.items.join(' · ') })}</p>
          )}
          {step.to && (
            <Button variant="link" size="sm" className="text-primary" onClick={() => { finish(); navigate(step.to!); }}>
              {t('tour.goThere')} →
            </Button>
          )}
        </div>

        <DialogFooter className="flex-row justify-between gap-2 sm:justify-between">
          <Button variant="outline" size="sm" onClick={() => setCurrent((c) => Math.max(0, c - 1))} disabled={current === 0} className="gap-1">
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            {t('tour.back')}
          </Button>
          <Button size="sm" onClick={() => (isLast ? finish() : setCurrent((c) => c + 1))} className="gap-1">
            {isLast ? t('tour.done') : t('tour.next')}
            {!isLast && <ChevronRight className="h-4 w-4" aria-hidden="true" />}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default OnboardingWalkthrough;
