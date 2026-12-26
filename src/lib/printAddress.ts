// A printed address card: the app's logo, the address code (UAC) large, its
// short code, the place, the town and region, a QR code to look it up, and
// when it was printed. Everything is drawn here: the QR code is made in the
// browser (no outside service sees the address) and every value is escaped.
import QRCode from 'qrcode';
import type { TFunction } from 'i18next';

export interface PrintableAddress {
  uac: string;
  shortCode?: string | null;
  building?: string | null;
  /** The person's own floor and door, already in words; never someone else's */
  unit?: string | null;
  place: string;
  city: string;
  region: string;
  verified?: boolean;
}

const LOGO = '/lovable-uploads/ff1703fb-c7ab-498c-8bb5-931d66522fba.png';

const escape = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

export const addressCardHtml = (a: PrintableAddress, qrDataUrl: string, t: TFunction, language: string, origin: string) => {
  const lines = [a.building, a.unit, a.place].filter(Boolean).map((x) => escape(String(x)));
  const printed = new Date().toLocaleDateString(language, { day: 'numeric', month: 'long', year: 'numeric' });
  return `<!DOCTYPE html>
<html lang="${escape(language)}">
<head>
<meta charset="utf-8">
<title>${escape(a.uac)} · ConEG</title>
<style>
  @page { size: A5 landscape; margin: 10mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: "Helvetica Neue", Arial, sans-serif; color: #12233d; background: #eef1f5;
         display: flex; align-items: center; justify-content: center; min-height: 100vh; padding: 24px;
         -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .card { width: 190mm; max-width: 100%; background: #fff; border-radius: 14px; overflow: hidden;
          box-shadow: 0 10px 30px rgba(18,35,61,.15); border: 1px solid #d9dee6; }
  .head { background: #12233d; color: #fff; display: flex; align-items: center; gap: 14px; padding: 16px 24px;
          border-bottom: 4px solid #c9a227; }
  .logo { background: #fff; border-radius: 6px; padding: 6px 8px; display: flex; }
  .logo img { height: 22px; width: auto; display: block; }
  .brand { font-size: 22px; font-weight: 700; letter-spacing: .5px; }
  .sub { font-size: 11px; opacity: .8; letter-spacing: .3px; text-transform: uppercase; }
  .body { display: flex; gap: 24px; padding: 24px; align-items: center; }
  .main { flex: 1; min-width: 0; }
  .label { font-size: 10px; text-transform: uppercase; letter-spacing: 1px; color: #5b6b82; margin-bottom: 4px; }
  .uac { font-family: "SF Mono", Menlo, Consolas, monospace; font-size: 30px; font-weight: 700; letter-spacing: 1px;
         color: #12233d; word-break: break-all; }
  .short { margin-top: 6px; display: inline-block; font-family: "SF Mono", Menlo, Consolas, monospace; font-size: 15px;
           background: #f6efd7; color: #6b5414; border-radius: 6px; padding: 3px 8px; }
  .address { margin-top: 18px; font-size: 15px; line-height: 1.5; }
  .address .town { font-weight: 600; }
  .badge { margin-top: 12px; display: inline-block; font-size: 11px; font-weight: 600; border-radius: 999px; padding: 3px 10px; }
  .badge.ok { background: #e3f4ea; color: #1d6b3d; }
  .badge.no { background: #f1f2f4; color: #5b6b82; }
  .qr { text-align: center; }
  .qr img { width: 150px; height: 150px; display: block; border: 1px solid #d9dee6; border-radius: 8px; padding: 6px; background: #fff; }
  .qr p { margin-top: 6px; font-size: 10px; color: #5b6b82; max-width: 150px; }
  .foot { border-top: 1px solid #e6e9ee; padding: 10px 24px; font-size: 10px; color: #5b6b82; display: flex; justify-content: space-between; gap: 12px; }
  @media print { body { background: #fff; padding: 0; min-height: auto; } .card { box-shadow: none; } }
</style>
</head>
<body>
  <div class="card">
    <div class="head">
      <span class="logo"><img src="${escape(origin + LOGO)}" alt=""></span>
      <div>
        <div class="brand">ConEG</div>
        <div class="sub">${escape(t('address:printCard.registry'))}</div>
      </div>
    </div>
    <div class="body">
      <div class="main">
        <div class="label">${escape(t('address:printCard.code'))}</div>
        <div class="uac">${escape(a.uac)}</div>
        ${a.shortCode ? `<div class="short">${escape(t('address:printCard.shortCode'))}: ${escape(a.shortCode)}</div>` : ''}
        <div class="address">
          ${lines.map((l) => `<div>${l}</div>`).join('')}
          <div class="town">${escape(a.city)}, ${escape(a.region)}</div>
          <div>${escape(t('address:printCard.country'))}</div>
        </div>
        ${a.verified === undefined ? '' : `<div class="badge ${a.verified ? 'ok' : 'no'}">${escape(t(a.verified ? 'address:printCard.verified' : 'address:printCard.notVerified'))}</div>`}
      </div>
      <div class="qr">
        <img src="${qrDataUrl}" alt="">
        <p>${escape(t('address:printCard.scan'))}</p>
      </div>
    </div>
    <div class="foot">
      <span>${escape(t('address:printCard.lookUp', { site: origin.replace(/^https?:\/\//, '') }))}</span>
      <span>${escape(t('address:printCard.printedOn', { date: printed }))}</span>
    </div>
  </div>
</body>
</html>`;
};

/** Opens the card in a new window and prints it once its pictures have loaded */
export const printAddressCard = async (a: PrintableAddress, t: TFunction, language: string) => {
  // Opened first, while the click still counts, so pop-up blockers allow it
  const win = window.open('', '_blank');
  if (!win) return false;
  const qr = await QRCode.toDataURL(a.uac, { width: 300, margin: 1, color: { dark: '#12233d', light: '#ffffff' } });
  win.document.write(addressCardHtml(a, qr, t, language, window.location.origin));
  win.document.close();
  const images = Array.from(win.document.images);
  await Promise.all(images.map((img) => (img.complete ? Promise.resolve() : new Promise((r) => { img.onload = r; img.onerror = r; }))));
  win.focus();
  win.print();
  return true;
};
