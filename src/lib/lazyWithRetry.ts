import { lazy, type ComponentType } from 'react';

const RELOAD_FLAG = 'lazy-chunk-reloaded';

/**
 * React.lazy with one recovery step for stale deployments.
 *
 * Each page and heavy tool is built into its own file with a hashed name.
 * When a new version is deployed while someone still has the old app open,
 * the old file names no longer exist and the import fails. In that case we
 * reload the page once to pick up the new version; if it fails again, the
 * error is real and is passed on.
 */
// Same constraint as React.lazy itself, which also accepts any props type.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyWithRetry<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
) {
  return lazy(async () => {
    try {
      const module = await factory();
      sessionStorage.removeItem(RELOAD_FLAG);
      return module;
    } catch (error) {
      if (!sessionStorage.getItem(RELOAD_FLAG)) {
        sessionStorage.setItem(RELOAD_FLAG, '1');
        window.location.reload();
        // Keep React suspended until the reload happens.
        return new Promise<{ default: T }>(() => {});
      }
      throw error;
    }
  });
}
