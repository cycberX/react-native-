import React, { useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { getApiErrorMessage } from '../../api';
import { SkeletonBox } from '../../components/SkeletonLoader';
import { useRealtime } from '../../context/RealtimeContext';
import { BillRecord, mapGuestSessionToBillRecord } from '../../types/bills';
import { printBillReceipt } from '../../utils/printBill';
import { colors, radii, shadows, typography } from '../../theme/tokens';

interface ManagerBillsScreenProps {
  onCreateBillPress: () => void;
  onSelectBill: (bill: BillRecord) => void;
}

export function ManagerBillsScreen({
  onCreateBillPress,
  onSelectBill,
}: ManagerBillsScreenProps) {
  const {
    guestSessions,
    guestSessionsLoading,
    refreshGuestSessions,
    updateGuestPaymentStatus,
    wsStatus,
  } = useRealtime();
  const [refreshing, setRefreshing] = useState(false);

  const bills = useMemo(
    () => guestSessions.map(mapGuestSessionToBillRecord),
    [guestSessions]
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshGuestSessions();
    } catch (err) {
      Alert.alert('Refresh failed', getApiErrorMessage(err, 'Could not load bills.'));
    } finally {
      setRefreshing(false);
    }
  };

  const handleMarkPaid = async (bill: BillRecord) => {
    if (!bill.sessionId) return;
    try {
      await updateGuestPaymentStatus(bill.sessionId, { paymentStatus: 'paid' });
    } catch (err) {
      Alert.alert('Update failed', getApiErrorMessage(err, 'Could not mark bill as paid.'));
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void handleRefresh()}
          colors={[colors.primary]}
          tintColor={colors.primary}
        />
      }
    >
      <View style={styles.topRow}>
        <Pressable
          onPress={onCreateBillPress}
          style={({ pressed }) => [styles.createBtn, pressed && styles.createBtnPressed]}
        >
          <MaterialIcons name="post-add" size={20} color={colors.onPrimary} />
          <Text style={styles.createBtnText}>Create bill</Text>
        </Pressable>

        <View style={styles.wsBadge}>
          <View
            style={[
              styles.wsDot,
              {
                backgroundColor:
                  wsStatus === 'connected'
                    ? colors.success
                    : wsStatus === 'connecting' || wsStatus === 'reconnecting'
                    ? colors.warning
                    : colors.outline,
              },
            ]}
          />
          <Text style={styles.wsText}>
            {wsStatus === 'connected' ? 'Live' : wsStatus === 'reconnecting' ? 'Syncing' : 'Offline'}
          </Text>
        </View>
      </View>

      {guestSessionsLoading && bills.length === 0 ? (
        <View style={styles.list}>
          {[1, 2, 3].map((k) => (
            <View key={k} style={styles.card}>
              <View style={styles.cardTop}>
                <View style={styles.info}>
                  <SkeletonBox width="38%" height={12} />
                  <SkeletonBox width="56%" height={16} />
                  <SkeletonBox width="48%" height={11} />
                </View>
                <SkeletonBox width={68} height={24} />
              </View>
            </View>
          ))}
        </View>
      ) : bills.length === 0 ? (
        <View style={styles.emptyCard}>
          <MaterialIcons name="receipt-long" size={32} color={colors.outline} />
          <Text style={styles.emptyTitle}>No live bills yet</Text>
          <Text style={styles.emptySub}>
            Real-time guest orders and bills will appear here automatically via WebSocket.
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {bills.map((bill) => {
            const itemCount = bill.items.reduce((sum, i) => sum + i.qty, 0);
            return (
              <Pressable
                key={bill.sessionId || bill.id}
                onPress={() => onSelectBill(bill)}
                style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
              >
                <View style={styles.cardTop}>
                  <View style={styles.info}>
                    <View style={styles.idRow}>
                      <Text style={styles.billId}>{bill.id}</Text>
                      {bill.isCustom ? (
                        <View style={styles.customTag}>
                          <Text style={styles.customTagText}>Custom</Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={styles.targetTitle}>{bill.target}</Text>
                    <Text style={styles.meta}>
                      {itemCount} {itemCount === 1 ? 'item' : 'items'} · {bill.time}
                    </Text>
                  </View>

                  <View style={styles.rightCol}>
                    <Text style={styles.totalMono}>₹{bill.total.toLocaleString()}</Text>
                    <View
                      style={[
                        styles.statusBadge,
                        bill.status === 'Paid'
                          ? { backgroundColor: colors.successContainer }
                          : { backgroundColor: colors.warningContainer },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusText,
                          bill.status === 'Paid'
                            ? { color: colors.onSuccessContainer }
                            : { color: colors.onWarningContainer },
                        ]}
                      >
                        {bill.status}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.footerRow}>
                  <Text style={styles.viewDetailLink}>View details →</Text>
                  <View style={styles.footerActions}>
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        void printBillReceipt(bill);
                      }}
                      hitSlop={6}
                      style={styles.printChip}
                      accessibilityLabel={`Print ${bill.id}`}
                    >
                      <MaterialIcons name="print" size={15} color={colors.primary} />
                      <Text style={styles.printChipText}>Print</Text>
                    </Pressable>
                    {bill.status !== 'Paid' ? (
                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation();
                          void handleMarkPaid(bill);
                        }}
                        hitSlop={6}
                        style={styles.markPaidChip}
                      >
                        <Text style={styles.markPaidText}>Mark paid</Text>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  container: { padding: 16, gap: 14, paddingBottom: 108 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  createBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 46,
    borderRadius: radii.default,
    backgroundColor: colors.primary,
    ...shadows.card,
  },
  createBtnPressed: { backgroundColor: colors.primaryContainer },
  createBtnText: { ...typography.labelLg, color: colors.onPrimary },
  wsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 46,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    paddingHorizontal: 12,
  },
  wsDot: { width: 8, height: 8, borderRadius: radii.full },
  wsText: { ...typography.labelSm, color: colors.onSurface },
  emptyCard: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 28,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { ...typography.titleMd, color: colors.onSurface },
  emptySub: { ...typography.bodySm, color: colors.onSurfaceVariant, textAlign: 'center' },
  list: { gap: 12 },
  card: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 14,
    gap: 10,
    ...shadows.card,
  },
  cardPressed: { backgroundColor: colors.surfaceContainerLow },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  info: { flex: 1, gap: 2 },
  idRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  billId: { ...typography.monoSm, color: colors.primary },
  customTag: {
    borderRadius: radii.sm,
    backgroundColor: colors.secondaryContainer,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  customTagText: { ...typography.labelSm, fontSize: 10, color: colors.onSecondaryContainer },
  targetTitle: { ...typography.titleSm, color: colors.onSurface },
  meta: { ...typography.labelSm, color: colors.onSurfaceVariant },
  rightCol: { alignItems: 'flex-end', gap: 6 },
  totalMono: { ...typography.monoMd, color: colors.onSurface, fontVariant: ['tabular-nums'] },
  statusBadge: { borderRadius: radii.sm, paddingHorizontal: 8, paddingVertical: 3 },
  statusText: { ...typography.labelSm },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: colors.surfaceContainer,
    paddingTop: 10,
  },
  viewDetailLink: { ...typography.labelSm, color: colors.primary },
  footerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  printChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  printChipText: { ...typography.labelSm, color: colors.primary },
  markPaidChip: {
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceVariant,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  markPaidText: { ...typography.labelSm, color: colors.primary },
});
