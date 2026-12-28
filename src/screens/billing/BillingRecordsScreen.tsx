import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { getApiErrorMessage, type GuestSessionRecord } from '../../api';
import { SessionListSkeleton } from '../../components/SkeletonLoader';
import { useRealtime } from '../../context/RealtimeContext';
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

function toPrintableBill(
  session: GuestSessionRecord,
  meta?: { hotelName?: string; hotelAddress?: string; gstNo?: string | null }
): BillRecord {
  const items = (session.orders ?? []).flatMap((o) =>
    o.items.map((item, idx) => ({
      id: item.itemId || `${o.orderId}-${idx}`,
      name: item.dishName,
      qty: item.quantity,
      price: item.unitPrice,
    }))
  );
  const subtotal = Number(session.totalAmount) || 0;
  return {
    id: session.orderNo
      ? `BILL-${session.orderNo}`
      : `BILL-${session.sessionId.slice(-6).toUpperCase()}`,
    sessionId: session.sessionId,
    targetType: /^room|^r[- ]?\d+/i.test(session.tableNo || '') ? 'Room' : 'Table',
    target: session.tableNo || 'Parcel',
    hotelName: meta?.hotelName,
    hotelAddress: meta?.hotelAddress,
    gstNo: meta?.gstNo ?? null,
    paymentNote: session.paymentNote,
    time: new Date(session.paidAt || session.updatedAt || session.createdAt).toLocaleTimeString(
      [],
      { hour: '2-digit', minute: '2-digit' }
    ),
    status: 'Paid',
    items,
    subtotal,
    taxPercent: 0,
    total: subtotal,
  };
}

export function BillingRecordsScreen({
  hotelId,
  hotelSlug,
  hotelName,
  hotelAddress,
  gstNo,
}: BillingRecordsScreenProps) {
  const { guestSessions, guestSessionsLoading, refreshGuestSessions } = useRealtime();
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>('all');

  const fetchRecords = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      setError(null);
      try {
        await refreshGuestSessions({
          ...(hotelId ? { hotelId } : {}),
          ...(hotelSlug ? { hotelSlug } : {}),
        });
      } catch (err) {
        setError(getApiErrorMessage(err, 'Failed to load billing records.'));
      } finally {
        if (isRefresh) setRefreshing(false);
      }
    },
    [refreshGuestSessions, hotelId, hotelSlug]
  );

  useEffect(() => {
    void fetchRecords(false);
  }, [fetchRecords]);

  const paidSessions = useMemo(
    () => guestSessions.filter((s) => s.paymentStatus === 'paid'),
    [guestSessions]
  );

  const groupedByDate = useMemo(() => {
    const map: Record<string, GuestSessionRecord[]> = {};
    for (const s of paidSessions) {
      const key = formatDateKey(s.paidAt || s.updatedAt || s.createdAt);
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
  }, [paidSessions]);

  const visibleGroups = useMemo(() => {
    if (selectedDate === 'all') return groupedByDate;
    return groupedByDate.filter((g) => g.dateKey === selectedDate);
  }, [groupedByDate, selectedDate]);

  const showSkeleton = guestSessionsLoading && guestSessions.length === 0;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void fetchRecords(true)}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
    >
      {/* Date Filter Pills */}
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
        {groupedByDate.map((g) => {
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

      {error ? (
        <Pressable onPress={() => void fetchRecords(false)} style={styles.errorBanner}>
          <MaterialIcons name="error-outline" size={18} color={colors.error} />
          <Text style={styles.errorText}>{error}</Text>
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
      ) : null}

      {showSkeleton ? (
        <SessionListSkeleton count={3} />
      ) : visibleGroups.length === 0 ? (
        <View style={styles.emptyCard}>
          <MaterialIcons name="receipt-long" size={32} color={colors.outline} />
          <Text style={styles.emptyTitle}>No settled invoices yet</Text>
          <Text style={styles.emptySub}>
            Paid guest session bills appear here grouped by date with print options.
          </Text>
        </View>
      ) : (
        <View style={styles.groups}>
          {visibleGroups.map((group) => (
            <View key={group.dateKey} style={styles.groupCard}>
              <View style={styles.groupHeader}>
                <View>
                  <Text style={styles.groupTitle}>{formatDateHeading(group.dateKey)}</Text>
                  <Text style={styles.groupSub}>
                    {group.items.length} bill{group.items.length === 1 ? '' : 's'} · ₹
                    {group.total.toLocaleString()}
                  </Text>
                </View>
              </View>

              {group.items.map((session, idx) => {
                const isLast = idx === group.items.length - 1;
                return (
                  <View
                    key={session.sessionId}
                    style={[styles.row, !isLast && styles.rowDivider]}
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
                            {session.paymentNote || 'Paid'}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.rowMeta}>
                        {session.tableNo || 'Walk-in'} · ₹
                        {(Number(session.totalAmount) || 0).toLocaleString()}
                      </Text>
                    </View>

                    <Pressable
                      onPress={() =>
                        void printBillReceipt(
                          toPrintableBill(session, { hotelName, hotelAddress, gstNo })
                        )
                      }
                      style={({ pressed }) => [styles.printBtn, pressed && styles.pressed]}
                    >
                      <MaterialIcons name="print" size={16} color={colors.onSurface} />
                      <Text style={styles.printText}>Print</Text>
                    </Pressable>
                  </View>
                );
              })}
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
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
    paddingVertical: 12,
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
  printBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radii.default,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  printText: { fontFamily: fonts.bodySemiBold, fontSize: 12, color: colors.onSurface },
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
});
