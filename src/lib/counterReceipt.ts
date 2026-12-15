// Money at the post office counter: amounts in CFA francs, and the printed receipt.
import type { CounterPayment } from '@/types/postal';

/** An amount in CFA francs, e.g. "1 500 FCFA" (no decimals: the franc has none) */
export const formatFcfa = (amount: number | null | undefined, language?: string): string =>
  amount == null ? '—' : `${new Intl.NumberFormat(language, { maximumFractionDigits: 0 }).format(amount)} FCFA`;

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

export interface ReceiptText {
  title: string;
  office: string;
  /** What was paid for, e.g. "Postage for ORD-2026-000123" */
  item: string;
  /** [label, value] rows: date, method, payer, reference, price, amount… */
  rows: [string, string][];
  /** Shown across a voided receipt */
  voided?: string;
  footer: string;
}

/** The receipt as a printable page (80 mm wide, for receipt printers or A4) */
export const receiptHtml = (payment: Pick<CounterPayment, 'receipt_number'>, text: ReceiptText): string => `<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>${escapeHtml(payment.receipt_number)}</title>
<style>
  @page { size: 80mm auto; margin: 4mm; }
  body { font-family: Arial, Helvetica, sans-serif; width: 72mm; margin: 0 auto; font-size: 9pt; color: #000; }
  h1 { font-size: 11pt; text-align: center; margin: 0 0 1mm; }
  .office { text-align: center; margin-bottom: 3mm; }
  .number { text-align: center; font-family: monospace; font-size: 11pt; font-weight: bold; border: 0.3mm solid #000; padding: 1.5mm; margin-bottom: 3mm; }
  .item { font-weight: bold; margin-bottom: 2mm; }
  table { width: 100%; border-collapse: collapse; }
  td { padding: 0.8mm 0; vertical-align: top; }
  td:last-child { text-align: right; }
  tr.total td { border-top: 0.3mm solid #000; font-weight: bold; font-size: 10pt; padding-top: 1.5mm; }
  .void { text-align: center; font-weight: bold; font-size: 12pt; border: 0.5mm solid #000; margin: 3mm 0; padding: 1mm; }
  .footer { text-align: center; margin-top: 4mm; font-size: 8pt; }
</style></head>
<body>
  <h1>${escapeHtml(text.title)}</h1>
  <div class="office">${escapeHtml(text.office)}</div>
  <div class="number">${escapeHtml(payment.receipt_number)}</div>
  ${text.voided ? `<div class="void">${escapeHtml(text.voided)}</div>` : ''}
  <div class="item">${escapeHtml(text.item)}</div>
  <table>
    ${text.rows.map(([label, value], i) =>
      `<tr${i === text.rows.length - 1 ? ' class="total"' : ''}><td>${escapeHtml(label)}</td><td>${escapeHtml(value)}</td></tr>`).join('')}
  </table>
  <div class="footer">${escapeHtml(text.footer)}</div>
</body></html>`;

/** Prints a page through a hidden frame, as labels are printed */
export const printHtml = (html: string) => {
  const frame = document.createElement('iframe');
  Object.assign(frame.style, { position: 'fixed', right: '0', bottom: '0', width: '0', height: '0', border: 'none' });
  document.body.appendChild(frame);
  const doc = frame.contentDocument;
  if (!doc) { frame.remove(); return; }
  doc.open();
  doc.write(html);
  doc.close();
  setTimeout(() => {
    frame.contentWindow?.print();
    setTimeout(() => frame.remove(), 1000);
  }, 100);
};
