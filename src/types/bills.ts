import type { GuestBillAdjustmentRecord, GuestSessionRecord } from '../api/registry';

export type BillStatus = 'Paid' | 'Pending' | 'Partial';

export interface BillLineItem {
  id: string;
  name: string;
  qty: number;
  price: number;
}

export interface BillRecord {
  id: string;
  sessionId?: string;
  target: string;
  targetType: 'Table' | 'Room' | 'Parcel';
  hotelName?: string;
  hotelAddress?: string;
  gstNo?: string | null;
  paymentNote?: string | null;
  adjustments?: GuestBillAdjustmentRecord[];
  customChargesTotal?: number;
  discountTotal?: number;
  gstAmount?: number;
  items: BillLineItem[];
  subtotal: number;
  taxPercent: number;
  total: number;
  status: BillStatus;
  time: string;
  isCustom?: boolean;
}

export interface BillableMenuItem {
  id: string;
  name: string;
  category: string;
  price: number;
}

export function mapGuestSessionToBillRecord(session: GuestSessionRecord): BillRecord {
  const items: BillLineItem[] = [];
  for (const order of session.orders ?? []) {
    for (const item of order.items ?? []) {
      items.push({
        id: `${order.orderId}_${item.itemId}`,
        name: item.dishName,
        qty: item.quantity,
        price: item.unitPrice,
      });
    }
  }

  const rawTarget = session.tableNo || 'Table';
  const isRoom = /^room|^r[- ]?\d+/i.test(rawTarget);
  const status: BillStatus =
    session.paymentStatus === 'paid'
      ? 'Paid'
      : session.paymentStatus === 'partial'
      ? 'Partial'
      : 'Pending';

  const subtotal = items.reduce((sum, i) => sum + i.qty * i.price, 0) || session.totalAmount || 0;
  const total = session.totalAmount || subtotal;

  const dateObj = session.orderTime ? new Date(session.orderTime) : new Date(session.createdAt);
  const time = Number.isNaN(dateObj.getTime())
    ? '--:--'
    : dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return {
    id: session.orderNo || `#${session.sessionId.slice(0, 6).toUpperCase()}`,
    sessionId: session.sessionId,
    target: rawTarget,
    targetType: isRoom ? 'Room' : 'Table',
    items,
    subtotal,
    taxPercent: 0,
    total,
    status,
    time,
    isCustom: false,
  };
}

export const SELECTABLE_TABLES = [
  'Table T-01',
  'Table T-02',
  'Table T-03',
  'Table T-04',
  'Table T-05',
  'Table T-06',
  'Table T-07',
  'Table T-08',
];

export const SELECTABLE_ROOMS = [
  'Room 101',
  'Room 102',
  'Room 201',
  'Room 202',
  'Room 204',
  'Room 301',
];

export const BILLABLE_MENU_ITEMS: BillableMenuItem[] = [];
