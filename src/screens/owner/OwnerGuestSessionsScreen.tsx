import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { colors, radii, shadows, typography } from '../../theme/tokens';

type OrderStatus = 'ordered' | 'items_added' | 'preparing' | 'ready' | 'served' | 'completed';
type PaymentStatus = 'unpaid' | 'partial' | 'paid' | 'refunded';

interface GuestSession {
  id: string;
  tableNo: string;
  orderNo: string;
  guestName: string;
  itemsCount: number;
  totalAmount: number;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  waiterCallPending: boolean;
}

const INITIAL_SESSIONS: GuestSession[] = [
  {
    id: 'gs1',
    tableNo: 'T-04',
    orderNo: '#ORD-1042',
    guestName: 'Meera Patel',
    itemsCount: 4,
    totalAmount: 1680,
    orderStatus: 'items_added',
    paymentStatus: 'unpaid',
    waiterCallPending: true,
  },
  {
    id: 'gs2',
    tableNo: 'T-12',
    orderNo: '#ORD-1041',
    guestName: 'Siddharth Rao',
    itemsCount: 2,
    totalAmount: 960,
    orderStatus: 'preparing',
    paymentStatus: 'unpaid',
    waiterCallPending: false,
  },
  {
    id: 'gs3',
    tableNo: 'T-07',
    orderNo: '#ORD-1039',
    guestName: 'Aisha Khan',
    itemsCount: 5,
    totalAmount: 2450,
    orderStatus: 'served',
    paymentStatus: 'paid',
    waiterCallPending: false,
  },
];

const NEXT_ORDER_STATUS: Record<OrderStatus, OrderStatus> = {
  ordered: 'preparing',
  items_added: 'preparing',
  preparing: 'ready',
  ready: 'served',
  served: 'completed',
  completed: 'completed',
};

export function OwnerGuestSessionsScreen() {
  const [filter, setFilter] = useState<'all' | 'unpaid' | 'calls'>('all');
  const [sessions, setSessions] = useState<GuestSession[]>(INITIAL_SESSIONS);

  const visible = sessions.filter((s) => {
    if (filter === 'unpaid') return s.paymentStatus !== 'paid';
    if (filter === 'calls') return s.waiterCallPending;
    return true;
  });

  const acknowledgeCall = (id: string) => {
    setSessions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, waiterCallPending: false } : s))
    );
  };

  const advanceOrder = (id: string) => {
    setSessions((prev) =>
      prev.map((s) =>
        s.id === id ? { ...s, orderStatus: NEXT_ORDER_STATUS[s.orderStatus] } : s
      )
    );
  };

  const markPaid = (id: string) => {
    setSessions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, paymentStatus: 'paid' } : s))
    );
  };

  return (
    <View style={styles.screen}>
      {/* Filter chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterBar}
        contentContainerStyle={styles.filterContent}
      >
        {(
          [
            { key: 'all', label: `All (${sessions.length})` },
            { key: 'unpaid', label: `Unpaid (${sessions.filter((s) => s.paymentStatus !== 'paid').length})` },
            { key: 'calls', label: `Waiter Calls (${sessions.filter((s) => s.waiterCallPending).length})` },
          ] as const
        ).map((chip) => (
          <Pressable
            key={chip.key}
            onPress={() => setFilter(chip.key)}
            style={[styles.chip, filter === chip.key && styles.chipActive]}
          >
            <Text style={[styles.chipText, filter === chip.key && styles.chipTextActive]}>
              {chip.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {visible.map((s) => (
          <View key={s.id} style={styles.card}>
            {s.waiterCallPending ? (
              <View style={styles.callBanner}>
                <MaterialIcons name="notifications-active" size={16} color={colors.onWarningContainer} />
                <Text style={styles.callBannerText}>Guest called waiter</Text>
                <Pressable onPress={() => acknowledgeCall(s.id)} style={styles.ackBtn}>
                  <Text style={styles.ackBtnText}>Acknowledge</Text>
                </Pressable>
              </View>
            ) : null}

            <View style={styles.topRow}>
              <View style={styles.tableBox}>
                <Text style={styles.tableNo}>{s.tableNo}</Text>
              </View>
              <View style={styles.meta}>
                <Text style={styles.guestName}>{s.guestName}</Text>
                <Text style={styles.orderMeta}>
                  {s.orderNo} · {s.itemsCount} items
                </Text>
              </View>
              <Text style={styles.amountMono}>₹{s.totalAmount.toLocaleString()}</Text>
            </View>

            <View style={styles.statusRow}>
              <View style={styles.statusPill}>
                <Text style={styles.statusPillText}>{s.orderStatus.replace('_', ' ')}</Text>
              </View>
              <View
                style={[
                  styles.payPill,
                  s.paymentStatus === 'paid'
                    ? { backgroundColor: colors.successContainer }
                    : { backgroundColor: colors.warningContainer },
                ]}
              >
                <Text
                  style={[
                    styles.payPillText,
                    s.paymentStatus === 'paid'
                      ? { color: colors.onSuccessContainer }
                      : { color: colors.onWarningContainer },
                  ]}
                >
                  {s.paymentStatus}
                </Text>
              </View>
            </View>

            <View style={styles.actionRow}>
              {s.orderStatus !== 'completed' ? (
                <Pressable onPress={() => advanceOrder(s.id)} style={styles.secondaryAction}>
                  <Text style={styles.secondaryActionText}>
                    Mark {NEXT_ORDER_STATUS[s.orderStatus]}
                  </Text>
                </Pressable>
              ) : null}
              {s.paymentStatus !== 'paid' ? (
                <Pressable onPress={() => markPaid(s.id)} style={styles.primaryAction}>
                  <Text style={styles.primaryActionText}>Mark paid</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  filterBar: {
    flexGrow: 0,
    backgroundColor: colors.surfaceContainerLowest,
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
  },
  filterContent: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  chip: {
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    paddingHorizontal: 14,
    paddingVertical: 7,
    backgroundColor: colors.surfaceContainerLowest,
  },
  chipActive: { borderColor: colors.primary, backgroundColor: colors.primary },
  chipText: { ...typography.labelSm, color: colors.onSurfaceVariant },
  chipTextActive: { color: colors.onPrimary },
  container: { padding: 16, gap: 12, paddingBottom: 32 },
  card: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 14,
    gap: 12,
    ...shadows.card,
  },
  callBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.warningContainer,
    borderRadius: radii.default,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  callBannerText: { ...typography.labelSm, color: colors.onWarningContainer, flex: 1 },
  ackBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.sm,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  ackBtnText: { ...typography.labelSm, color: colors.onPrimary },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tableBox: {
    width: 48,
    height: 44,
    borderRadius: radii.default,
    backgroundColor: colors.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tableNo: { ...typography.monoMd, color: colors.primary },
  meta: { flex: 1, gap: 2 },
  guestName: { ...typography.titleSm, color: colors.onSurface },
  orderMeta: { ...typography.monoSm, color: colors.onSurfaceVariant },
  amountMono: { ...typography.monoMd, color: colors.onSurface, fontVariant: ['tabular-nums'] },
  statusRow: { flexDirection: 'row', gap: 8 },
  statusPill: {
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceContainerHigh,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  statusPillText: { ...typography.labelSm, color: colors.onSurface, textTransform: 'capitalize' },
  payPill: { borderRadius: radii.sm, paddingHorizontal: 8, paddingVertical: 4 },
  payPillText: { ...typography.labelSm, textTransform: 'capitalize' },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceContainer,
    paddingTop: 10,
  },
  secondaryAction: {
    flex: 1,
    minHeight: 38,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryActionText: { ...typography.labelSm, color: colors.onSurface },
  primaryAction: {
    flex: 1,
    minHeight: 38,
    borderRadius: radii.default,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryActionText: { ...typography.labelSm, color: colors.onPrimary },
});
