import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import {
  apiRegistry,
  getApiErrorMessage,
  type HistorySessionRecord,
} from '../../api';
import { SessionListSkeleton } from '../../components/SkeletonLoader';
import { colors, fonts, radii, shadows, spacing } from '../../theme/tokens';
import type { BillRecord } from '../../types/bills';
import { printBillReceipt } from '../../utils/printBill';

interface BillingRecordsScreenProps {
  hotelId?: string;
  hotelSlug?: string;
  hotelName?: string;
  hotelAddress?: string;
  gstNo?: string | null;
}

function formatDateKey(iso?: string | null): string {
  if (!iso) return 'Unknown Date';
  try {
    const d = new Date(iso);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
  } catch {
    return 'Unknown Date';
  }
}

function formatDateHeading(key: string): string {
  if (key === 'Unknown Date') return key;
  try {
    return new Date(`${key}T00:00:00`).toLocaleDateString('en-IN', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return key;
  }
}

function formatTime(iso?: string | null): string {
  if (!iso) return '--:--';
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '--:--';
  }
}

function sessionToPrintableBill(
  session: HistorySessionRecord,
  meta?: { hotelName?: string; hotelAddress?: string; gstNo?: string | null }
): BillRecord {
  const items = (session.orders ?? []).flatMap((o) =>
    (o.items ?? []).map((item, idx) => ({
      id: item.itemId || `${o.orderId}-${idx}`,
      name: item.dishName,
      qty: item.quantity,
      price: item.unitPrice,
    }))
  );
  const subtotal = session.bill?.subtotal ?? (Number(session.totalAmount) || 0);
  const taxPercent = session.bill?.hasGst ? session.bill.gstRatePercent : 0;
  const gstAmount = session.bill?.gstAmount ?? 0;
  const total = session.bill?.grandTotal ?? subtotal;
  return {
    id: session.orderNo
      ? `BILL-${session.orderNo}`
      : `BILL-${session.sessionId.slice(-6).toUpperCase()}`,
    sessionId: session.sessionId,
    targetType: /^room|^r[- ]?\d+/i.test(session.tableNo || '') ? 'Room' : 'Table',
    target: session.tableNo || 'Parcel',
    hotelName: meta?.hotelName,
    hotelAddress: meta?.hotelAddress,
    gstNo: session.bill?.gstNo ?? meta?.gstNo ?? null,
    paymentNote: session.paymentNote,
    adjustments: session.adjustments,
    customChargesTotal: session.bill?.customChargesTotal,
    discountTotal: session.bill?.discountTotal,
    gstAmount,
    time: formatTime(session.paidAt || session.orderTime || session.archivedAt),
    status:
      session.paymentStatus === 'paid'
        ? 'Paid'
        : session.paymentStatus === 'partial'
        ? 'Partial'
        : 'Pending',
    items,
    subtotal,
    taxPercent,
    total,
  };
}

export function BillingRecordsScreen({
  hotelId,
  hotelSlug,
  hotelName,
  hotelAddress,
  gstNo,
}: BillingRecordsScreenProps) {
  const [sessions, setSessions] = useState<HistorySessionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>('all');
  const [sessionDetail, setSessionDetail] = useState<HistorySessionRecord | null>(null);

  const fetchHistory = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const res = await apiRegistry.guestSessions.historySessions({
          ...(hotelId ? { hotelId } : {}),
          ...(hotelSlug ? { hotelSlug } : {}),
          limit: 50,
        });
        setSessions(res.data?.items ?? []);
      } catch (err) {
        setError(getApiErrorMessage(err, 'Failed to load archived records.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [hotelId, hotelSlug]
  );

  useEffect(() => {
    void fetchHistory(false);
  }, [fetchHistory]);

  const groupedSessions = useMemo(() => {
    const map: Record<string, HistorySessionRecord[]> = {};
    for (const s of sessions) {
      const key = formatDateKey(s.paidAt || s.orderTime || s.archivedAt);
      if (!map[key]) map[key] = [];
      map[key].push(s);
    }
    return Object.entries(map)
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([dateKey, items]) => ({
        dateKey,
        items,
        total: items.reduce((sum, i) => sum + (Number(i.totalAmount) || 0), 0),
      }));
  }, [sessions]);

  const visibleSessions =
    selectedDate === 'all'
      ? groupedSessions
      : groupedSessions.filter((g) => g.dateKey === selectedDate);

  const detailItems = useMemo(
    () =>
      (sessionDetail?.orders ?? []).flatMap((o) =>
        (o.items ?? []).map((item, idx) => ({
          key: `${o.orderId}-${idx}`,
          name: item.dishName,
          qty: item.quantity,
          rate: item.unitPrice,
          total: item.lineTotal,
        }))
      ),
    [sessionDetail]
  );

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void fetchHistory(true)}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* Date Filter Pills */}
        {groupedSessions.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            <Pressable
              onPress={() => setSelectedDate('all')}
              style={[styles.pill, selectedDate === 'all' && styles.pillActive]}
            >
              <Text style={[styles.pillText, selectedDate === 'all' && styles.pillTextActive]}>
                All dates
              </Text>
            </Pressable>
            {groupedSessions.map((g) => {
              const active = selectedDate === g.dateKey;
              return (
                <Pressable
                  key={g.dateKey}
                  onPress={() => setSelectedDate(g.dateKey)}
                  style={[styles.pill, active && styles.pillActive]}
                >
                  <Text style={[styles.pillText, active && styles.pillTextActive]}>
                    {formatDateHeading(g.dateKey)}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        {error ? (
          <Pressable onPress={() => void fetchHistory(false)} style={styles.errorBanner}>
            <MaterialIcons name="error-outline" size={18} color={colors.error} />
            <Text style={styles.errorText}>{error}</Text>
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        ) : null}

        {loading ? (
          <SessionListSkeleton count={4} />
        ) : visibleSessions.length === 0 ? (
          <View style={styles.emptyCard}>
            <MaterialIcons name="receipt-long" size={32} color={colors.outline} />
            <Text style={styles.emptyTitle}>No archived records yet</Text>
            <Text style={styles.emptySub}>
              Settled bills archived in history appear here sorted latest to oldest.
            </Text>
          </View>
        ) : (
          <View style={styles.groups}>
            {visibleSessions.map((group) => (
              <View key={group.dateKey} style={styles.groupCard}>
                <View style={styles.groupHeader}>
                  <Text style={styles.groupTitle}>{formatDateHeading(group.dateKey)}</Text>
                  <Text style={styles.groupSub}>
                    {group.items.length} bill{group.items.length === 1 ? '' : 's'} · ₹
                    {group.total.toLocaleString()}
                  </Text>
                </View>

                {group.items.map((session, idx) => {
                  const isLast = idx === group.items.length - 1;
                  return (
                    <Pressable
                      key={session.sessionId}
                      onPress={() => setSessionDetail(session)}
                      style={({ pressed }) => [
                        styles.row,
                        !isLast && styles.rowDivider,
                        pressed && styles.pressed,
                      ]}
                    >
                      <View style={styles.rowInfo}>
                        <View style={styles.rowTop}>
                          <Text style={styles.billId}>
                            {session.orderNo
                              ? `#${session.orderNo}`
                              : `#${session.sessionId.slice(-6).toUpperCase()}`}
                          </Text>
                          <View style={styles.modeChip}>
                            <Text style={styles.modeChipText}>
                              {session.paymentNote || session.paymentStatus.toUpperCase()}
                            </Text>
                          </View>
                        </View>
                        <Text style={styles.rowMeta}>
                          {session.tableNo || 'Parcel'} · ₹
                          {(Number(session.totalAmount) || 0).toLocaleString()} ·{' '}
                          {formatTime(session.paidAt || session.orderTime || session.archivedAt)}
                        </Text>
                      </View>
                      <MaterialIcons name="chevron-right" size={20} color={colors.outline} />
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Full Record Detail Modal */}
      <Modal
        visible={!!sessionDetail}
        transparent
        animationType="fade"
        onRequestClose={() => setSessionDetail(null)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={styles.dismissLayer}
            onPress={() => setSessionDetail(null)}
          />
          {sessionDetail && (
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <View>
                  <Text style={styles.modalTitle}>
                    {sessionDetail.orderNo
                      ? `#${sessionDetail.orderNo}`
                      : `#${sessionDetail.sessionId.slice(-6).toUpperCase()}`}
                  </Text>
                  <Text style={styles.modalSub}>
                    {sessionDetail.tableNo || 'Parcel'} ·{' '}
                    {formatDateHeading(
                      formatDateKey(
                        sessionDetail.paidAt || sessionDetail.orderTime || sessionDetail.archivedAt
                      )
                    )}{' '}
                    ·{' '}
                    {formatTime(
                      sessionDetail.paidAt || sessionDetail.orderTime || sessionDetail.archivedAt
                    )}
                  </Text>
                </View>
                <Pressable onPress={() => setSessionDetail(null)} style={styles.closeBtn}>
                  <MaterialIcons name="close" size={20} color={colors.onSurface} />
                </Pressable>
              </View>

              {/* Status & Guest Info */}
              <View style={styles.metaBox}>
                <View style={styles.metaLine}>
                  <Text style={styles.metaLabel}>Payment</Text>
                  <View style={styles.paidBadge}>
                    <Text style={styles.paidBadgeText}>
                      {sessionDetail.paymentStatus.toUpperCase()}
                      {sessionDetail.paymentNote ? ` · ${sessionDetail.paymentNote}` : ''}
                    </Text>
                  </View>
                </View>
                {sessionDetail.guestName ? (
                  <View style={styles.metaLine}>
                    <Text style={styles.metaLabel}>Guest</Text>
                    <Text style={styles.metaVal}>{sessionDetail.guestName}</Text>
                  </View>
                ) : null}
                {sessionDetail.guestPhone ? (
                  <View style={styles.metaLine}>
                    <Text style={styles.metaLabel}>Phone</Text>
                    <Text style={styles.metaVal}>{sessionDetail.guestPhone}</Text>
                  </View>
                ) : null}
              </View>

              {/* Itemized Table: Menu | Qty | Rate | Amount */}
              <ScrollView style={{ maxHeight: 240 }} showsVerticalScrollIndicator={false}>
                <View style={styles.itemsBox}>
                  <View style={styles.tableHeader}>
                    <Text style={[styles.colHeader, { flex: 2 }]}>Item</Text>
                    <Text style={[styles.colHeader, styles.colCenter]}>Qty</Text>
                    <Text style={[styles.colHeader, styles.colRight]}>Rate</Text>
                    <Text style={[styles.colHeader, styles.colRight]}>Amt</Text>
                  </View>
                  {detailItems.length === 0 ? (
                    <Text style={styles.emptySub}>No item breakdown recorded.</Text>
                  ) : (
                    detailItems.map((item) => (
                      <View key={item.key} style={styles.itemRow}>
                        <Text style={[styles.itemName, { flex: 2 }]} numberOfLines={2}>
                          {item.name}
                        </Text>
                        <Text style={[styles.itemNum, styles.colCenter]}>{item.qty}</Text>
                        <Text style={[styles.itemNum, styles.colRight]}>₹{item.rate}</Text>
                        <Text style={[styles.itemAmt, styles.colRight]}>₹{item.total}</Text>
                      </View>
                    ))
                  )}
                </View>

                {/* Applied Charges & Discounts */}
                {(sessionDetail.adjustments ?? []).length > 0 && (
                  <View style={styles.adjBox}>
                    <Text style={styles.adjTitle}>Charges &amp; Discounts</Text>
                    {(sessionDetail.adjustments ?? []).map((adj) => {
                      const isDiscount = adj.kind === 'discount';
                      return (
                        <View key={adj.adjustmentId} style={styles.summaryLine}>
                          <Text style={styles.adjLabel}>
                            {adj.label} (
                            {adj.valueType === 'percentage' ? `${adj.value}%` : `₹${adj.value}`})
                          </Text>
                          <Text
                            style={[
                              styles.summaryVal,
                              isDiscount && { color: colors.success },
                            ]}
                          >
                            {isDiscount ? '−' : '+'}₹{adj.computedAmount.toLocaleString()}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                )}
              </ScrollView>

              {/* Totals Breakdown */}
              <View style={styles.totalsBox}>
                <View style={styles.summaryLine}>
                  <Text style={styles.summaryLabel}>Subtotal</Text>
                  <Text style={styles.summaryVal}>
                    ₹{(sessionDetail.bill?.subtotal ?? Number(sessionDetail.totalAmount) ?? 0).toLocaleString()}
                  </Text>
                </View>
                {(sessionDetail.bill?.customChargesTotal ?? 0) > 0 ? (
                  <View style={styles.summaryLine}>
                    <Text style={styles.summaryLabel}>Custom Charges</Text>
                    <Text style={styles.summaryVal}>
                      +₹{sessionDetail.bill?.customChargesTotal.toLocaleString()}
                    </Text>
                  </View>
                ) : null}
                {(sessionDetail.bill?.discountTotal ?? 0) > 0 ? (
                  <View style={styles.summaryLine}>
                    <Text style={styles.summaryLabel}>Discount</Text>
                    <Text style={[styles.summaryVal, { color: colors.success }]}>
                      −₹{sessionDetail.bill?.discountTotal.toLocaleString()}
                    </Text>
                  </View>
                ) : null}
                {sessionDetail.bill?.hasGst ? (
                  <View style={styles.summaryLine}>
                    <Text style={styles.summaryLabel}>
                      GST ({sessionDetail.bill.gstRatePercent}%)
                    </Text>
                    <Text style={styles.summaryVal}>
                      ₹{sessionDetail.bill.gstAmount.toLocaleString()}
                    </Text>
                  </View>
                ) : null}
                <View style={[styles.summaryLine, styles.grandLine]}>
                  <Text style={styles.totalLabel}>Grand Total</Text>
                  <Text style={styles.totalVal}>
                    ₹{(sessionDetail.bill?.grandTotal ?? Number(sessionDetail.totalAmount) ?? 0).toLocaleString()}
                  </Text>
                </View>
              </View>

              <Pressable
                onPress={() =>
                  void printBillReceipt(
                    sessionToPrintableBill(sessionDetail, {
                      hotelName,
                      hotelAddress,
                      gstNo,
                    })
                  )
                }
                style={({ pressed }) => [styles.modalPrintBtn, pressed && styles.pressed]}
              >
                <MaterialIcons name="print" size={18} color={colors.onPrimary} />
                <Text style={styles.modalPrintText}>Print Receipt</Text>
              </Pressable>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  container: { flex: 1 },
  content: { padding: spacing.gutterLg, paddingBottom: 108, gap: spacing.gutterMd },
  filterRow: { gap: 8, paddingVertical: 2 },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  pillActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  pillText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.onSurface },
  pillTextActive: { color: colors.onPrimary },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.errorContainer,
    borderRadius: radii.default,
    padding: 12,
  },
  errorText: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.onErrorContainer },
  retryText: { fontFamily: fonts.bodySemiBold, fontSize: 13, color: colors.primary },
  groups: { gap: 14 },
  groupCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    overflow: 'hidden',
    ...shadows.card,
  },
  groupHeader: {
    backgroundColor: colors.surfaceContainerLow,
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  groupTitle: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.onSurface },
  groupSub: { fontFamily: fonts.body, fontSize: 12, color: colors.onSurfaceVariant },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: colors.outlineVariant },
  rowInfo: { flex: 1, gap: 3 },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  billId: { fontFamily: fonts.monoMedium, fontSize: 13, color: colors.onSurface },
  modeChip: {
    backgroundColor: colors.infoContainer,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.sm,
  },
  modeChipText: { fontFamily: fonts.bodySemiBold, fontSize: 11, color: colors.onInfoContainer },
  rowMeta: { fontFamily: fonts.body, fontSize: 13, color: colors.onSurfaceVariant },
  emptyCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 28,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.onSurface },
  emptySub: { fontFamily: fonts.body, fontSize: 13, color: colors.onSurfaceVariant, textAlign: 'center' },
  pressed: { opacity: 0.85 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(31, 27, 23, 0.48)',
    justifyContent: 'center',
    padding: 16,
  },
  dismissLayer: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  modalCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.lg,
    padding: 18,
    gap: 12,
    maxHeight: '88%',
    ...shadows.overlay,
  },
  modalHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  modalTitle: { fontFamily: fonts.headline, fontSize: 20, color: colors.onSurface },
  modalSub: { fontFamily: fonts.mono, fontSize: 11, color: colors.onSurfaceVariant, marginTop: 2 },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaBox: {
    backgroundColor: colors.surfaceContainerLow,
    borderRadius: radii.default,
    padding: 10,
    gap: 5,
  },
  metaLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  metaLabel: { fontFamily: fonts.body, fontSize: 12, color: colors.onSurfaceVariant },
  metaVal: { fontFamily: fonts.bodySemiBold, fontSize: 12, color: colors.onSurface },
  paidBadge: {
    backgroundColor: colors.successContainer,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.sm,
  },
  paidBadgeText: { fontFamily: fonts.bodySemiBold, fontSize: 11, color: colors.onSuccessContainer },
  itemsBox: {
    backgroundColor: colors.surfaceContainerLow,
    borderRadius: radii.default,
    padding: 10,
    gap: 7,
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
    paddingBottom: 5,
  },
  colHeader: { fontFamily: fonts.bodySemiBold, fontSize: 11, color: colors.onSurfaceVariant, flex: 0.7 },
  colCenter: { textAlign: 'center', flex: 0.45 },
  colRight: { textAlign: 'right', flex: 0.75 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  itemName: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.onSurface },
  itemNum: { fontFamily: fonts.mono, fontSize: 12, color: colors.onSurfaceVariant },
  itemAmt: { fontFamily: fonts.monoMedium, fontSize: 12, color: colors.onSurface },
  adjBox: {
    marginTop: 8,
    backgroundColor: colors.surfaceContainerLow,
    borderRadius: radii.default,
    padding: 10,
    gap: 4,
  },
  adjTitle: { fontFamily: fonts.bodySemiBold, fontSize: 11, color: colors.onSurfaceVariant, marginBottom: 2 },
  adjLabel: { fontFamily: fonts.body, fontSize: 12, color: colors.onSurface, flex: 1 },
  totalsBox: {
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
    paddingTop: 10,
    gap: 4,
  },
  summaryLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  summaryLabel: { fontFamily: fonts.body, fontSize: 13, color: colors.onSurfaceVariant },
  summaryVal: { fontFamily: fonts.mono, fontSize: 13, color: colors.onSurface },
  grandLine: { borderTopWidth: 1, borderTopColor: colors.outlineVariant, paddingTop: 8, marginTop: 4 },
  totalLabel: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.onSurface },
  totalVal: { fontFamily: fonts.headline, fontSize: 21, color: colors.primary },
  modalPrintBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    borderRadius: radii.default,
    paddingVertical: 13,
  },
  modalPrintText: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.onPrimary },
});
