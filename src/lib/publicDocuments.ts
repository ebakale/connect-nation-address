// The documentation published on the public site: each document is a file in
// the repository's docs/ folder, bundled as text and downloaded only when its
// page is opened, with a PDF of it in public/docs/. They are written in Spanish.
export const DOCUMENTS: Record<string, { titleKey: string; summaryKey: string; pdf: string; lang: string; load: () => Promise<{ default: string }> }> = {
  'como-funciona': {
    titleKey: 'site.howItWorks', summaryKey: 'site.howItWorksSummary', pdf: '/docs/coneg-como-funciona.pdf', lang: 'es',
    load: () => import('../../docs/coneg-como-funciona.md?raw'),
  },
  'manual-ciudadanos': {
    titleKey: 'site.citizenManual', summaryKey: 'site.citizenManualSummary', pdf: '/docs/coneg-manual-ciudadanos.pdf', lang: 'es',
    load: () => import('../../docs/coneg-manual-ciudadanos.md?raw'),
  },
  'manual-personal': {
    titleKey: 'site.staffManual', summaryKey: 'site.staffManualSummary', pdf: '/docs/coneg-manual-personal.pdf', lang: 'es',
    load: () => import('../../docs/coneg-manual-personal.md?raw'),
  },
};
