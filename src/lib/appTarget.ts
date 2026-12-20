/**
 * Which app this build is.
 *
 * - `web`: the website, with the public pages, the citizen app and staff
 *   work in one place. This is the default build (`npm run build`).
 * - `citizen`: the ConEG phone app for the public (store ID gq.coneg.app).
 *   It has the website's public pages and opens on its home page; signed
 *   in, it opens on the citizen app. It has no staff pages.
 * - `staff`: the ConEG Staff phone app (store ID gq.coneg.staff). It has the
 *   website's public pages and opens on its home page; signed in, on staff
 *   work. People without staff roles are sent to ConEG.
 *
 * Set at build time with VITE_APP_TARGET; `npm run app:citizen` and
 * `npm run app:staff` (scripts/build-app.mjs) set it for the phone apps.
 */
export type AppTarget = 'web' | 'citizen' | 'staff';

export const APP_TARGETS = ['web', 'citizen', 'staff'] as const satisfies readonly AppTarget[];

export const parseAppTarget = (value: string | undefined): AppTarget =>
  (APP_TARGETS as readonly string[]).includes(value ?? '') ? (value as AppTarget) : 'web';

export const APP_TARGET: AppTarget = parseAppTarget(import.meta.env.VITE_APP_TARGET);

export const isCitizenApp = APP_TARGET === 'citizen';
export const isStaffApp = APP_TARGET === 'staff';

/** Where each app starts, and where someone lands after signing in. */
export const startPath = (target: AppTarget = APP_TARGET) =>
  target === 'citizen' ? '/citizen' : target === 'staff' ? '/dashboard' : '/';
