// Ties a detail panel to the page address: "?order=<id>" opens that order.
// Links can point straight at a record, and the back button closes the panel.
import { useCallback } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';

export const useDetailParam = (name: string) => {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const id = params.get(name);

  const open = useCallback((value: string) => {
    const next = new URLSearchParams(params);
    next.set(name, value);
    // Switching from one record to another replaces the entry, so back still closes the panel
    setParams(next, { replace: params.has(name), state: { detailPanel: true } });
  }, [name, params, setParams]);

  const close = useCallback(() => {
    // Opened from the list: step back, so forward reopens it
    if ((location.state as { detailPanel?: boolean } | null)?.detailPanel) {
      navigate(-1);
      return;
    }
    // Opened from a link: there is nothing to step back to here. The link's
    // action (?do=..., from My work) goes with it
    const next = new URLSearchParams(params);
    next.delete(name);
    next.delete('do');
    setParams(next, { replace: true });
  }, [location.state, name, navigate, params, setParams]);

  return { id, open, close };
};
