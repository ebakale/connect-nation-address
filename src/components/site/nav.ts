/** The public website's menu, in order: the path and its label key in common.json. */
export const SITE_NAV = [
  { to: '/', key: 'site.nav.home', end: true },
  { to: '/about', key: 'site.nav.about' },
  { to: '/search', key: 'site.nav.search' },
  { to: '/track', key: 'site.nav.track' },
  { to: '/help', key: 'site.nav.help' },
  { to: '/documentation', key: 'site.nav.documentation' },
] as const;
