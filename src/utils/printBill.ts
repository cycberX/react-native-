import { Alert } from 'react-native';
import * as Print from 'expo-print';

import { BillRecord } from '../types/bills';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildBillReceiptHtml(bill: BillRecord): string {
  const gstAmount =
    typeof bill.gstAmount === 'number'
      ? bill.gstAmount
      : bill.taxPercent > 0
      ? Math.round(bill.subtotal * (bill.taxPercent / 100))
      : 0;

  const rows = bill.items
    .map(
      (item) => `
        <tr>
          <td style="padding: 8px 0; border-bottom: 1px dashed #d6cfc9;">
            <div style="font-weight: 600; color: #1f1b17;">${escapeHtml(item.name)}</div>
            <div style="font-size: 12px; color: #5c534c;">${item.qty} × ₹${item.price}</div>
          </td>
          <td style="padding: 8px 0; border-bottom: 1px dashed #d6cfc9; text-align: right; font-family: monospace; color: #1f1b17;">
            ₹${(item.qty * item.price).toLocaleString()}
          </td>
        </tr>`
    )
    .join('');

  const adjRows = (bill.adjustments ?? [])
    .map((adj) => {
      const isDiscount = adj.kind === 'discount';
      const sign = isDiscount ? '−' : '+';
      const color = isDiscount ? '#006D30' : '#1f1b17';
      return `
        <div style="display: flex; justify-content: space-between; margin-bottom: 4px; color: ${color};">
          <span>${escapeHtml(adj.label)} (${adj.valueType === 'percentage' ? `${adj.value}%` : `₹${adj.value}`})</span>
          <span style="font-family: monospace;">${sign}₹${adj.computedAmount.toLocaleString()}</span>
        </div>`;
    })
    .join('');

  const isPaid = bill.status === 'Paid';
  const statusLabel = isPaid
    ? `PAID${bill.paymentNote ? ` · ${bill.paymentNote}` : ''}`
    : bill.status === 'Partial'
    ? 'PARTIAL PAYMENT'
    : 'UNPAID';
  const statusColor = isPaid ? '#006D30' : bill.status === 'Partial' ? '#2151DA' : '#9B4500';
  const statusBg = isPaid ? '#95F8A7' : bill.status === 'Partial' ? '#DCE1FF' : '#FFDBCA';

  const hotelTitle = bill.hotelName?.trim() || 'Hotel Invoice';
  const hotelAddress = bill.hotelAddress?.trim();
  const gstNo = bill.gstNo?.trim();

  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(bill.id)} — ${escapeHtml(hotelTitle)}</title>
  </head>
  <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 24px; color: #1f1b17; background: #ffffff;">
    <div style="max-width: 360px; margin: 0 auto; border: 1px solid #c0c9c3; border-radius: 12px; padding: 20px;">
      <div style="text-align: center; border-bottom: 2px solid #003629; padding-bottom: 12px; margin-bottom: 14px;">
        <div style="font-size: 20px; font-weight: 700; color: #003629; letter-spacing: 0.3px;">${escapeHtml(hotelTitle)}</div>
        ${hotelAddress ? `<div style="font-size: 11px; color: #404945; margin-top: 3px;">${escapeHtml(hotelAddress)}</div>` : ''}
        ${gstNo ? `<div style="font-size: 11px; font-family: monospace; color: #1f1b17; margin-top: 3px;">GSTIN: ${escapeHtml(gstNo)}</div>` : ''}
      </div>

      <div style="display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 6px;">
        <span style="color: #5c534c;">Bill No</span>
        <span style="font-family: monospace; font-weight: 600;">${escapeHtml(bill.id)}</span>
      </div>
      <div style="display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 6px;">
        <span style="color: #5c534c;">${escapeHtml(bill.targetType)}</span>
        <span style="font-weight: 600;">${escapeHtml(bill.target)}</span>
      </div>
      <div style="display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 6px;">
        <span style="color: #5c534c;">Time</span>
        <span style="font-family: monospace;">${escapeHtml(bill.time)}</span>
      </div>
      <div style="display: flex; justify-content: space-between; align-items: center; font-size: 13px; margin-bottom: 14px;">
        <span style="color: #5c534c;">Payment Status</span>
        <span style="background: ${statusBg}; color: ${statusColor}; padding: 3px 9px; border-radius: 4px; font-size: 11px; font-weight: 700;">
          ${escapeHtml(statusLabel)}
        </span>
      </div>

      <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
        <thead>
          <tr>
            <th style="text-align: left; font-size: 11px; text-transform: uppercase; color: #5c534c; border-bottom: 1px solid #c0c9c3; padding-bottom: 6px;">Item</th>
            <th style="text-align: right; font-size: 11px; text-transform: uppercase; color: #5c534c; border-bottom: 1px solid #c0c9c3; padding-bottom: 6px;">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${rows}
        </tbody>
      </table>

      <div style="margin-top: 14px; font-size: 13px;">
        <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
          <span style="color: #5c534c;">Subtotal</span>
          <span style="font-family: monospace;">₹${bill.subtotal.toLocaleString()}</span>
        </div>
        ${adjRows}
        ${bill.taxPercent > 0 || gstAmount > 0 ? `
        <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
          <span style="color: #5c534c;">GST (${bill.taxPercent}%)</span>
          <span style="font-family: monospace;">₹${gstAmount.toLocaleString()}</span>
        </div>` : `
        <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
          <span style="color: #5c534c;">GST</span>
          <span style="font-family: monospace;">₹0</span>
        </div>`}
        <div style="display: flex; justify-content: space-between; font-size: 16px; font-weight: 700; color: #003629; border-top: 2px solid #003629; padding-top: 8px;">
          <span>Grand Total</span>
          <span style="font-family: monospace;">₹${bill.total.toLocaleString()}</span>
        </div>
      </div>

      <div style="text-align: center; font-size: 11px; color: #707974; margin-top: 18px; padding-top: 10px; border-top: 1px dashed #c0c9c3;">
        Thank you for visiting ${escapeHtml(hotelTitle)}!
      </div>
    </div>
  </body>
</html>`;
}

export async function printBillReceipt(bill: BillRecord): Promise<void> {
  try {
    const html = buildBillReceiptHtml(bill);
    await Print.printAsync({ html });
  } catch {
    Alert.alert('Print error', 'Could not open the print dialog. Please try again.');
  }
}
