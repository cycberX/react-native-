import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import {
  apiRegistry,
  getApiErrorMessage,
  type GuestBillAdjustmentKind,
  type GuestBillAdjustmentValueType,
  type GuestPaymentStatus,
  type GuestSessionBillData,
  type GuestSessionRecord,
} from '../../api';
import { SessionListSkeleton } from '../../components/SkeletonLoader';
import { useRealtime } from '../../context/RealtimeContext';
import { colors, fonts, radii, shadows, spacing } from '../../theme/tokens';
import type { BillRecord } from '../../types/bills';
import { printBillReceipt } from '../../utils/printBill';

type PaymentFilter = 'all' | GuestPaymentStatus;
const PAYMENT_MODES = ['UPI', 'Cash', 'Card'] as const;

interface BillingSessionsScreenProps {
  hotelId?: string;
  hotelSlug?: string;
  hotelName?: string;
  hotelAddress?: string;
  gstNo?: string | null;
  readOnly?: boolean;
}

function getPaymentBadge(status: GuestPaymentStatus) {
  switch (status) {
    case 'paid':
      return { bg: colors.successContainer, fg: colors.onSuccessContainer, label: 'Paid' };
    case 'partial':
      return { bg: colors.infoContainer, fg: colors.onInfoContainer, label: 'Partial' };
    case 'refunded':
      return { bg: colors.errorContainer, fg: colors.onErrorContainer, label: 'Refunded' };
    case 'unpaid':
    default:
      return { bg: colors.warningContainer, fg: colors.onWarningContainer, label: 'Pending' };
  }
}

function formatTime(iso?: string | null): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

function buildPrintableBill(
  session: GuestSessionRecord,
  billData?: GuestSessionBillData | null,
  meta?: { hotelName?: string; hotelAddress?: string; gstNo?: string | null }
): BillRecord {
  const items = (
    billData?.items ?? (session.orders ?? []).flatMap((order) => order.items)
  ).map((item, idx) => ({
    id: item.itemId || `${session.sessionId}-${idx}`,
    name: item.dishName,
    qty: item.quantity,
    price: item.unitPrice,
  }));
  const subtotal = billData?.summary.subtotal ?? (Number(session.totalAmount) || 0);
  const taxPercent = billData?.summary.hasGst ? billData.summary.gstRatePercent : 0;
  const gstAmount = billData?.summary.gstAmount ?? 0;
  const total = billData?.summary.grandTotal ?? subtotal;
  return {
    id: session.orderNo
      ? `BILL-${session.orderNo}`
      : `BILL-${session.sessionId.slice(-6).toUpperCase()}`,
    sessionId: session.sessionId,
    targetType: /^room|^r[- ]?\d+/i.test(session.tableNo || '') ? 'Room' : 'Table',
    target: session.tableNo || 'Parcel',
    hotelName: meta?.hotelName,
    hotelAddress: meta?.hotelAddress,
    gstNo: billData?.summary.gstNo ?? meta?.gstNo ?? null,
    paymentNote: session.paymentNote,
    adjustments: billData?.adjustments,
    customChargesTotal: billData?.summary.customChargesTotal,
    discountTotal: billData?.summary.discountTotal,
    gstAmount,
    time: formatTime(session.orderTime || session.createdAt),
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

export function BillingSessionsScreen({
  hotelId,
  hotelSlug,
  hotelName,
  hotelAddress,
  gstNo,
  readOnly = false,
}: BillingSessionsScreenProps) {
  const {
    guestSessions,
    guestSessionsLoading,
    refreshGuestSessions,
    updateGuestPaymentStatus,
  } = useRealtime();

  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<PaymentFilter>('all');
  const [modeBySession, setModeBySession] = useState<Record<string, string>>({});
  const [busySessionId, setBusySessionId] = useState<string | null>(null);
  const [detailTarget, setDetailTarget] = useState<GuestSessionRecord | null>(null);
  const [billData, setBillData] = useState<GuestSessionBillData | null>(null);
  const [billLoading, setBillLoading] = useState(false);

  // Bill adjustments (RBAC: manager, billing, owner)
  const [adjKind, setAdjKind] = useState<GuestBillAdjustmentKind>('charge');
  const [adjValueType, setAdjValueType] = useState<GuestBillAdjustmentValueType>('fixed');
  const [adjLabel, setAdjLabel] = useState('');
  const [adjValue, setAdjValue] = useState('');
  const [adjBusy, setAdjBusy] = useState(false);

  const loadBillDetail = useCallback(async (sessionId: string) => {
    setBillLoading(true);
    try {
      const res = await apiRegistry.guestSessions.getBill(sessionId);
      setBillData(res.data ?? null);
    } catch {
      setBillData(null);
    } finally {
      setBillLoading(false);
    }
  }, []);

  useEffect(() => {
    if (detailTarget?.sessionId) {
      void loadBillDetail(detailTarget.sessionId);
    } else {
      setBillData(null);
      setAdjLabel('');
      setAdjValue('');
    }
  }, [detailTarget?.sessionId, loadBillDetail]);

  const handleApplyAdjustment = async () => {
    if (!detailTarget || readOnly) return;
    const numericVal = Number(adjValue);
    if (!adjLabel.trim() || !Number.isFinite(numericVal) || numericVal <= 0) {
      Alert.alert('Invalid adjustment', 'Enter a label and a value greater than 0.');
      return;
    }
    setAdjBusy(true);
    try {
      await apiRegistry.guestSessions.applyBillAdjustments({
        sessionIds: [detailTarget.sessionId],
        adjustments: [
          {
            kind: adjKind,
            label: adjLabel.trim(),
            valueType: adjValueType,
            value: numericVal,
          },
        ],
      });
      setAdjLabel('');
      setAdjValue('');
      await Promise.all([
        loadBillDetail(detailTarget.sessionId),
        refreshGuestSessions({
          ...(hotelId ? { hotelId } : {}),
          ...(hotelSlug ? { hotelSlug } : {}),
        }),
      ]);
    } catch (err) {
      Alert.alert(
        'Adjustment failed',
        getApiErrorMessage(err, 'Could not apply charge or discount.')
      );
    } finally {
      setAdjBusy(false);
    }
  };

  const handleRemoveAdjustment = async (adjustmentId: string) => {
    if (!detailTarget || readOnly) return;
    setAdjBusy(true);
    try {
      await apiRegistry.guestSessions.removeBillAdjustment(
        detailTarget.sessionId,
        adjustmentId
      );
      await Promise.all([
        loadBillDetail(detailTarget.sessionId),
        refreshGuestSessions({
          ...(hotelId ? { hotelId } : {}),
          ...(hotelSlug ? { hotelSlug } : {}),
        }),
      ]);
    } catch (err) {
      Alert.alert(
        'Remove failed',
        getApiErrorMessage(err, 'Could not remove adjustment.')
      );
    } finally {
      setAdjBusy(false);
    }
  };

  const fetchSessions = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      setError(null);
      try {
        await refreshGuestSessions({
          ...(hotelId ? { hotelId } : {}),
          ...(hotelSlug ? { hotelSlug } : {}),
        });
      } catch (err) {
        setError(getApiErrorMessage(err, 'Failed to load payment sessions.'));
      } finally {
        if (isRefresh) setRefreshing(false);
      }
    },
    [refreshGuestSessions, hotelId, hotelSlug]
  );

  useEffect(() => {
    void fetchSessions(false);
  }, [fetchSessions]);

  const sortedSessions = useMemo(
    () =>
      [...guestSessions].sort((a, b) =>
        (b.updatedAt || b.createdAt || '').localeCompare(a.updatedAt || a.createdAt || '')
      ),
    [guestSessions]
  );

  const counts = useMemo(() => {
    const map: Record<PaymentFilter, number> = {
      all: sortedSessions.length,
      unpaid: 0,
      partial: 0,
      paid: 0,
      refunded: 0,
    };
    for (const s of sortedSessions) {
      map[s.paymentStatus] = (map[s.paymentStatus] || 0) + 1;
    }
    return map;
  }, [sortedSessions]);

  const filteredSessions = useMemo(() => {
    if (filter === 'all') return sortedSessions;
    return sortedSessions.filter((s) => s.paymentStatus === filter);
  }, [sortedSessions, filter]);

  const handleUpdatePayment = async (
    session: GuestSessionRecord,
    status: GuestPaymentStatus,
    note?: string
  ) => {
    if (readOnly) return;
    setBusySessionId(session.sessionId);
    try {
      const updated = await updateGuestPaymentStatus(session.sessionId, {
        paymentStatus: status,
        paymentNote: note,
      });
      if (detailTarget?.sessionId === session.sessionId) {
        setDetailTarget(updated);
      }
    } catch (err) {
      Alert.alert(
        'Update failed',
        getApiErrorMessage(err, 'Could not update payment status.')
      );
    } finally {
      setBusySessionId(null);
    }
  };

  const showSkeleton = guestSessionsLoading && guestSessions.length === 0;

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void fetchSessions(true)}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {(
            [
              ['all', 'All'],
              ['unpaid', 'Pending'],
              ['partial', 'Partial'],
              ['paid', 'Paid'],
              ['refunded', 'Refunded'],
            ] as Array<[PaymentFilter, string]>
          ).map(([key, label]) => {
            const active = filter === key;
            return (
              <Pressable
                key={key}
                onPress={() => setFilter(key)}
                style={[styles.filterPill, active && styles.filterPillActive]}
              >
                <Text style={[styles.filterText, active && styles.filterTextActive]}>
                  {label} ({counts[key]})
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {error ? (
          <Pressable onPress={() => void fetchSessions(false)} style={styles.errorBanner}>
            <MaterialIcons name="error-outline" size={18} color={colors.error} />
            <Text style={styles.errorText}>{error}</Text>
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        ) : null}

        {showSkeleton ? (
          <SessionListSkeleton count={4} />
        ) : filteredSessions.length === 0 ? (
          <View style={styles.emptyCard}>
            <MaterialIcons name="payments" size={32} color={colors.outline} />
            <Text style={styles.emptyTitle}>No bills in this status</Text>
            <Text style={styles.emptySub}>
              Live orders and guest session bills update automatically over WebSocket.
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            {filteredSessions.map((session) => {
              const badge = getPaymentBadge(session.paymentStatus);
              const selectedMode = modeBySession[session.sessionId] || 'UPI';
              const isBusy = busySessionId === session.sessionId;
              const itemsPreview = (session.orders ?? [])
                .flatMap((o) => o.items.map((i) => `${i.quantity}x ${i.dishName}`))
                .slice(0, 3)
                .join(', ');

              return (
                <Pressable
                  key={session.sessionId}
                  onPress={() => setDetailTarget(session)}
                  style={({ pressed }) => [
                    styles.card,
                    session.paymentStatus === 'unpaid' && styles.cardPendingBorder,
                    pressed && styles.cardPressed,
                  ]}
                >
                  <View style={styles.cardHeader}>
                    <View style={styles.cardHeaderLeft}>
                      <Text style={styles.billTitle}>
                        {session.orderNo
                          ? `#${session.orderNo}`
                          : `#${session.sessionId.slice(-6).toUpperCase()}`}{' '}
                        · {session.tableNo || 'Walk-in'}
                      </Text>
                      <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                        <Text style={[styles.badgeText, { color: badge.fg }]}>
                          {badge.label}
                          {session.paymentNote ? ` · ${session.paymentNote}` : ''}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.amountText}>
                      ₹{(Number(session.totalAmount) || 0).toLocaleString()}
                    </Text>
                  </View>

                  <Text style={styles.itemsPreview} numberOfLines={2}>
                    {itemsPreview || 'No items ordered yet'}
                  </Text>

                  {!readOnly && session.paymentStatus !== 'paid' && (
                    <View style={styles.actionBar}>
                      <View style={styles.modeRow}>
                        {PAYMENT_MODES.map((mode) => {
                          const active = selectedMode === mode;
                          return (
                            <Pressable
                              key={mode}
                              onPress={() =>
                                setModeBySession((prev) => ({
                                  ...prev,
                                  [session.sessionId]: mode,
                                }))
                              }
                              style={[
                                styles.modeChip,
                                active && styles.modeChipActive,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.modeChipText,
                                  active && styles.modeChipTextActive,
                                ]}
                              >
                                {mode}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>

                      <Pressable
                        disabled={isBusy}
                        onPress={() =>
                          void handleUpdatePayment(session, 'paid', selectedMode)
                        }
                        style={({ pressed }) => [
                          styles.payBtn,
                          (pressed || isBusy) && styles.pressed,
                        ]}
                      >
                        {isBusy ? (
                          <ActivityIndicator size="small" color={colors.onPrimary} />
                        ) : (
                          <Text style={styles.payBtnText}>Mark as paid</Text>
                        )}
                      </Pressable>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Bill Details Modal */}
      <Modal
        visible={!!detailTarget}
        transparent
        animationType="fade"
        onRequestClose={() => setDetailTarget(null)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={styles.dismissLayer}
            onPress={() => setDetailTarget(null)}
          />
          {detailTarget && (
            <View style={styles.modalCard}>
              <View style={styles.detailHeader}>
                <View>
                  <Text style={styles.modalTitle}>
                    {detailTarget.tableNo || 'Walk-in'} Bill
                  </Text>
                  <Text style={styles.modalSub}>
                    {detailTarget.orderNo
                      ? `#${detailTarget.orderNo}`
                      : detailTarget.sessionId.slice(-8).toUpperCase()}{' '}
                    · {formatTime(detailTarget.orderTime || detailTarget.createdAt)}
                  </Text>
                </View>
                <Pressable
                  onPress={() => setDetailTarget(null)}
                  style={styles.closeBtn}
                >
                  <MaterialIcons name="close" size={20} color={colors.onSurface} />
                </Pressable>
              </View>

              <ScrollView style={styles.detailScroll} showsVerticalScrollIndicator={false}>
                <View style={styles.itemsBox}>
                  {(billData?.items ??
                    (detailTarget.orders ?? []).flatMap((o) => o.items)
                  ).map((item, idx) => (
                    <View key={`${item.itemId}-${idx}`} style={styles.itemRow}>
                      <Text style={styles.itemQty}>{item.quantity}×</Text>
                      <Text style={styles.itemName}>{item.dishName}</Text>
                      <Text style={styles.itemPrice}>₹{item.lineTotal.toFixed(0)}</Text>
                    </View>
                  ))}
                  {(detailTarget.orders ?? []).length === 0 ? (
                    <Text style={styles.emptySub}>No dishes ordered yet.</Text>
                  ) : null}
                </View>

                {/* Applied Adjustments (from hosted cloud bill API) */}
                {billLoading ? (
                  <ActivityIndicator
                    size="small"
                    color={colors.primary}
                    style={{ marginVertical: 10 }}
                  />
                ) : (billData?.adjustments ?? []).length > 0 ? (
                  <View style={styles.adjListBox}>
                    <Text style={styles.adjSectionTitle}>Applied Adjustments</Text>
                    {(billData?.adjustments ?? []).map((adj) => (
                      <View key={adj.adjustmentId} style={styles.adjRow}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.adjLabel}>
                            {adj.kind === 'discount' ? '− ' : '+ '}
                            {adj.label}
                          </Text>
                          <Text style={styles.adjMeta}>
                            {adj.kind} ·{' '}
                            {adj.valueType === 'percentage'
                              ? `${adj.value}%`
                              : `₹${adj.value}`}
                          </Text>
                        </View>
                        <Text
                          style={[
                            styles.adjAmount,
                            adj.kind === 'discount'
                              ? { color: colors.success }
                              : { color: colors.onSurface },
                          ]}
                        >
                          {adj.kind === 'discount' ? '−' : '+'}₹
                          {adj.computedAmount.toFixed(0)}
                        </Text>
                        {!readOnly && (
                          <Pressable
                            disabled={adjBusy}
                            onPress={() => void handleRemoveAdjustment(adj.adjustmentId)}
                            hitSlop={8}
                          >
                            <MaterialIcons name="delete-outline" size={18} color={colors.error} />
                          </Pressable>
                        )}
                      </View>
                    ))}
                  </View>
                ) : null}

                {/* Add Charge / Discount (RBAC: manager, billing, owner) */}
                {!readOnly && (
                  <View style={styles.adjFormBox}>
                    <Text style={styles.adjSectionTitle}>Add Charge / Discount</Text>
                    <View style={styles.toggleRow}>
                      {(['charge', 'discount'] as const).map((k) => (
                        <Pressable
                          key={k}
                          onPress={() => setAdjKind(k)}
                          style={[
                            styles.smallToggle,
                            adjKind === k && styles.smallToggleActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.smallToggleText,
                              adjKind === k && styles.smallToggleTextActive,
                            ]}
                          >
                            {k === 'charge' ? '+ Charge' : '− Discount'}
                          </Text>
                        </Pressable>
                      ))}
                      {(['fixed', 'percentage'] as const).map((t) => (
                        <Pressable
                          key={t}
                          onPress={() => setAdjValueType(t)}
                          style={[
                            styles.smallToggle,
                            adjValueType === t && styles.smallToggleActiveAlt,
                          ]}
                        >
                          <Text
                            style={[
                              styles.smallToggleText,
                              adjValueType === t && { color: colors.primary },
                            ]}
                          >
                            {t === 'fixed' ? '₹' : '%'}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                    <View style={styles.adjInputsRow}>
                      <TextInput
                        value={adjLabel}
                        onChangeText={setAdjLabel}
                        placeholder="Label (e.g. Packaging)"
                        placeholderTextColor={colors.outline}
                        style={[styles.adjInput, { flex: 1.5 }]}
                      />
                      <TextInput
                        value={adjValue}
                        onChangeText={setAdjValue}
                        placeholder={adjValueType === 'fixed' ? 'Amt' : '%'}
                        placeholderTextColor={colors.outline}
                        keyboardType="numeric"
                        style={[styles.adjInput, { flex: 0.7 }]}
                      />
                      <Pressable
                        disabled={adjBusy}
                        onPress={() => void handleApplyAdjustment()}
                        style={styles.adjApplyBtn}
                      >
                        <Text style={styles.adjApplyText}>Apply</Text>
                      </Pressable>
                    </View>
                  </View>
                )}
              </ScrollView>

              <View style={styles.detailTotals}>
                <View style={styles.totalLine}>
                  <Text style={styles.totalLabel}>Subtotal</Text>
                  <Text style={styles.totalVal}>
                    ₹{(billData?.summary.subtotal ?? Number(detailTarget.totalAmount) ?? 0).toLocaleString()}
                  </Text>
                </View>
                {(billData?.summary.customChargesTotal ?? 0) > 0 ? (
                  <View style={styles.totalLine}>
                    <Text style={styles.totalLabel}>Custom Charges</Text>
                    <Text style={styles.totalVal}>
                      +₹{billData?.summary.customChargesTotal.toLocaleString()}
                    </Text>
                  </View>
                ) : null}
                {(billData?.summary.discountTotal ?? 0) > 0 ? (
                  <View style={styles.totalLine}>
                    <Text style={styles.totalLabel}>Discount</Text>
                    <Text style={[styles.totalVal, { color: colors.success }]}>
                      −₹{billData?.summary.discountTotal.toLocaleString()}
                    </Text>
                  </View>
                ) : null}
                {billData?.summary.hasGst ? (
                  <View style={styles.totalLine}>
                    <Text style={styles.totalLabel}>
                      GST ({billData.summary.gstRatePercent}%)
                    </Text>
                    <Text style={styles.totalVal}>
                      ₹{billData.summary.gstAmount.toLocaleString()}
                    </Text>
                  </View>
                ) : (
                  <View style={styles.totalLine}>
                    <Text style={styles.totalLabel}>GST</Text>
                    <Text style={styles.totalVal}>₹0 (No GSTIN)</Text>
                  </View>
                )}
                <View style={[styles.totalLine, styles.grandLine]}>
                  <Text style={styles.grandLabel}>Grand Total</Text>
                  <Text style={styles.grandVal}>
                    ₹{(billData?.summary.grandTotal ?? Number(detailTarget.totalAmount) ?? 0).toLocaleString()}
                  </Text>
                </View>
              </View>

              <View style={styles.modalBtnRow}>
                <Pressable
                  onPress={() =>
                    void printBillReceipt(
                      buildPrintableBill(detailTarget, billData, {
                        hotelName,
                        hotelAddress,
                        gstNo,
                      })
                    )
                  }
                  style={styles.printBtn}
                >
                  <MaterialIcons name="print" size={18} color={colors.onSurface} />
                  <Text style={styles.printBtnText}>Print</Text>
                </Pressable>

                {!readOnly && detailTarget.paymentStatus !== 'paid' && (
                  <Pressable
                    onPress={() =>
                      void handleUpdatePayment(
                        detailTarget,
                        'paid',
                        modeBySession[detailTarget.sessionId] || 'UPI'
                      )
                    }
                    style={styles.modalPayBtn}
                  >
                    <Text style={styles.modalPayBtnText}>Mark Paid</Text>
                  </Pressable>
                )}
              </View>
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
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  filterPillActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.onSurface },
  filterTextActive: { color: colors.onPrimary },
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
  list: { gap: 12 },
  card: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 14,
    gap: 10,
    ...shadows.card,
  },
  cardPendingBorder: { borderColor: '#E59B69' },
  cardPressed: { opacity: 0.92 },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  cardHeaderLeft: { flex: 1, gap: 6 },
  billTitle: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.onSurface },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: radii.sm },
  badgeText: { fontFamily: fonts.bodySemiBold, fontSize: 11 },
  amountText: { fontFamily: fonts.monoMedium, fontSize: 16, color: colors.onSurface },
  itemsPreview: { fontFamily: fonts.body, fontSize: 13, color: colors.onSurfaceVariant },
  actionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
    paddingTop: 10,
  },
  modeRow: { flexDirection: 'row', gap: 6 },
  modeChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLow,
  },
  modeChipActive: { backgroundColor: colors.secondaryContainer, borderColor: colors.secondary },
  modeChipText: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.onSurfaceVariant },
  modeChipTextActive: { color: colors.onSecondaryContainer, fontFamily: fonts.bodySemiBold },
  payBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.default,
    paddingHorizontal: 14,
    paddingVertical: 9,
    minWidth: 96,
    alignItems: 'center',
  },
  payBtnText: { fontFamily: fonts.bodySemiBold, fontSize: 12, color: colors.onPrimary },
  pressed: { opacity: 0.85 },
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
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(31, 27, 23, 0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  dismissLayer: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  modalCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.lg,
    padding: 20,
    gap: 12,
    ...shadows.overlay,
  },
  detailHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  modalTitle: { fontFamily: fonts.headline, fontSize: 20, color: colors.onSurface },
  modalSub: { fontFamily: fonts.mono, fontSize: 12, color: colors.onSurfaceVariant },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailScroll: { maxHeight: 300 },
  adjListBox: {
    marginTop: 10,
    backgroundColor: colors.surfaceContainerLow,
    borderRadius: radii.default,
    padding: 10,
    gap: 6,
  },
  adjSectionTitle: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  adjRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  adjLabel: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.onSurface },
  adjMeta: { fontFamily: fonts.body, fontSize: 11, color: colors.onSurfaceVariant },
  adjAmount: { fontFamily: fonts.monoMedium, fontSize: 13 },
  adjFormBox: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radii.default,
    padding: 10,
    gap: 8,
  },
  toggleRow: { flexDirection: 'row', gap: 6 },
  smallToggle: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
  },
  smallToggleActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  smallToggleActiveAlt: { backgroundColor: colors.surfaceVariant, borderColor: colors.primary },
  smallToggleText: { fontFamily: fonts.bodyMedium, fontSize: 11, color: colors.onSurfaceVariant },
  smallToggleTextActive: { color: colors.onPrimary },
  adjInputsRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  adjInput: {
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceContainerLowest,
    paddingHorizontal: 8,
    height: 36,
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.onSurface,
  },
  adjApplyBtn: {
    backgroundColor: colors.secondary,
    borderRadius: radii.sm,
    height: 36,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  adjApplyText: { fontFamily: fonts.bodySemiBold, fontSize: 12, color: colors.onSecondary },
  itemsBox: { backgroundColor: colors.surfaceContainerLow, borderRadius: radii.default, padding: 12, gap: 6 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  itemQty: { fontFamily: fonts.monoMedium, fontSize: 13, color: colors.primary, width: 26 },
  itemName: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.onSurface },
  itemPrice: { fontFamily: fonts.mono, fontSize: 13, color: colors.onSurface },
  detailTotals: { gap: 4, borderTopWidth: 1, borderTopColor: colors.outlineVariant, paddingTop: 10 },
  totalLine: { flexDirection: 'row', justifyContent: 'space-between' },
  totalLabel: { fontFamily: fonts.body, fontSize: 13, color: colors.onSurfaceVariant },
  totalVal: { fontFamily: fonts.mono, fontSize: 13, color: colors.onSurface },
  grandLine: { borderTopWidth: 1, borderTopColor: colors.outlineVariant, paddingTop: 8, marginTop: 4 },
  grandLabel: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.onSurface },
  grandVal: { fontFamily: fonts.headline, fontSize: 20, color: colors.primary },
  modalBtnRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  printBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radii.default,
    paddingVertical: 12,
  },
  printBtnText: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.onSurface },
  modalPayBtn: {
    flex: 1,
    backgroundColor: colors.primary,
    borderRadius: radii.default,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalPayBtnText: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.onPrimary },
});
