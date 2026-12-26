// Text and links that people typed, made safe to put into a page.

/** Text for an HTML string (map pop-ups, printed pages): shown as typed, never run as code */
export const escapeHtml = (value: string | number | null | undefined): string =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

/** A web address to open, or undefined when it is not one (such as "javascript:…"). "www.site.gq" gets https:// */
export const webLink = (value: string | null | undefined): string | undefined => {
  const typed = value?.trim();
  if (!typed) return undefined;
  if (/^https?:\/\//i.test(typed)) return typed;
  // Anything else goes after https://, so that it can only ever be a web page
  const link = `https://${typed}`;
  try { new URL(link); return link; } catch { return undefined; }
};

/** The words of a piece of HTML, without its formatting */
export const htmlToText = (html: string): string =>
  (new DOMParser().parseFromString(html.replace(/<(div|br|p)\b/gi, ' <$1'), 'text/html').body.textContent ?? '').replace(/\s+/g, ' ').trim();
