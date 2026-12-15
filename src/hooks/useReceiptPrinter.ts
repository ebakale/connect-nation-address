// Prints a counter receipt in the person's language.
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import { formatFcfa, printHtml, receiptHtml } from '@/lib/counterReceipt';
import type { CounterPayment } from '@/types/postal';
import { fetchPostOfficeCode } from './usePostOfficeStaff';

export const useReceiptPrinter = () => {
  const { t, i18n } = useTranslation('postal');

  /** `item` says what was paid for, e.g. "Postage · ORD-2026-000123" */
  return async (payment: CounterPayment, item: string) => {
    const office = await fetchPostOfficeCode(payment.post_office_id);
    const money = (n: number) => formatFcfa(n, i18n.language);
    const rows: [string, string][] = [
      [t('payments.receipt.date'), format(new Date(payment.received_at), 'dd/MM/yyyy HH:mm')],
      [t('payments.receipt.method'), t(`payments.methods.${payment.method}`)],
    ];
    if (payment.payer_name) rows.push([t('payments.receipt.payer'), payment.payer_name]);
    if (payment.reference) rows.push([t('payments.receipt.reference'), payment.reference]);
    if (payment.waiver_reason) rows.push([t('payments.receipt.waivedBecause'), payment.waiver_reason]);
    if (payment.paid_until_after) rows.push([t('payments.receipt.paidUntil'), payment.paid_until_after]);
    if (payment.method === 'waived') rows.push([t('payments.receipt.price'), money(payment.price)]);
    rows.push([t('payments.receipt.total'), money(payment.amount)]);
    printHtml(receiptHtml(payment, {
      title: t('payments.receipt.title'),
      office: office ? `${office.name} (${office.code})` : '',
      item,
      rows,
      voided: payment.voided_at ? t('payments.receipt.voided') : undefined,
      footer: t('payments.receipt.footer'),
    }));
  };
};
