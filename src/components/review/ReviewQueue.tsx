// A list of what waits for a reviewer, the oldest first. One is opened at a time,
// and once it is decided the next opens by itself. The open one is in the page
// address (?request=<id>), so My work can link straight to it.
import { useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { formatDistanceToNowStrict } from 'date-fns';
import { CheckCircle2, ChevronRight, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export interface QueueItem {
  id: string;
  title: string;
  /** What it is, and where */
  detail: string;
  since: string;
  note?: { text: string; tone: 'waiting' | 'ready' | 'plain' };
}

interface ReviewQueueProps<T extends QueueItem> {
  param: string;
  items: T[] | undefined;
  failed: boolean;
  onRetry: () => void;
  empty: string;
  /** What the reviewer sees for one of them. `next` goes on to the following one */
  children: (item: T, actions: { next: () => void; leave: () => void }) => ReactNode;
}

const PAGE = 30;

export const ReviewQueue = <T extends QueueItem>({ param, items, failed, onRetry, empty, children }: ReviewQueueProps<T>) => {
  const { t } = useTranslation('registry');
  const [params, setParams] = useSearchParams();
  const [shown, setShown] = useState(PAGE);
  // Decided here a moment ago: the list may still hold them until it is read again
  const done = useRef(new Set<string>());
  const openId = params.get(param);

  const open = (id: string | null, replace = false) => {
    const next = new URLSearchParams(params);
    if (id) next.set(param, id);
    else next.delete(param);
    setParams(next, { replace });
  };

  if (failed && !items) {
    return (
      <div role="alert" className="space-y-3 py-8 text-center">
        <p>{t('queue.failed')}</p>
        <Button variant="outline" onClick={onRetry}>{t('queue.retry')}</Button>
      </div>
    );
  }
  if (!items) return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" aria-label={t('queue.loading')} /></div>;

  // One sent to a field agent stays in the list, as waiting for the visit
  const waiting = items.filter((i) => !done.current.has(i.id) || i.note?.tone === 'waiting');
  // The ones a field agent is still visiting can wait
  const ready = waiting.filter((i) => i.note?.tone !== 'waiting');
  const current = items.find((i) => i.id === openId);

  if (current) {
    const next = () => {
      done.current.add(current.id);
      const position = items.indexOf(current);
      const rest = ready.filter((i) => i.id !== current.id);
      const following = rest.find((i) => items.indexOf(i) > position) ?? rest[0];
      open(following?.id ?? null, true);
      onRetry();
    };
    return (
      <div className="space-y-4" data-testid="review">
        <p className="text-sm text-muted-foreground">{t('queue.remaining', { count: ready.filter((i) => i.id !== current.id).length })}</p>
        <div key={current.id}>{children(current, { next, leave: () => open(null, true) })}</div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {openId && <p role="status" className="rounded-md border p-3 text-sm">{t('queue.gone')}</p>}
      {waiting.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-12 text-center text-muted-foreground">
          <CheckCircle2 className="h-10 w-10" aria-hidden="true" />
          <p>{empty}</p>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-medium">{t('queue.count', { count: waiting.length })}</p>
            {ready.length > 0 && <Button size="lg" className="w-full sm:w-auto" onClick={() => open(ready[0].id)}>{t('queue.start')}</Button>}
          </div>
          <ul className="divide-y rounded-lg border bg-card" data-testid="review-list">
            {waiting.slice(0, shown).map((i) => (
              <li key={i.id}>
                <button type="button" onClick={() => open(i.id)} className="flex w-full items-center gap-3 p-3 text-left hover:bg-muted/50">
                  <span className="min-w-0 flex-1 space-y-0.5">
                    <span className="block break-words font-medium">{i.title}</span>
                    <span className="block break-words text-sm text-muted-foreground">{i.detail}</span>
                    {i.note && <Badge variant={i.note.tone === 'ready' ? 'success' : 'outline'}>{i.note.text}</Badge>}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">{formatDistanceToNowStrict(new Date(i.since), { addSuffix: true })}</span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
          {waiting.length > shown && <Button variant="outline" onClick={() => setShown(shown + PAGE)}>{t('queue.more')}</Button>}
        </>
      )}
    </div>
  );
};
