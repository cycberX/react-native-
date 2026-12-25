import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { BillRecord } from '../../types/bills';
import { printBillReceipt } from '../../utils/printBill';
import { colors, radii, shadows, typography } from '../../theme/tokens';

interface ManagerBillDetailScreenProps {
  bill: BillRecord;
  onBack: () => void;
  onMarkPaid: (billId: string) => void;
}

export function ManagerBillDetailScreen({
  bill,
  onBack,
  onMarkPaid,
}: ManagerBillDetailScreenProps) {
  const taxAmount = Math.round(bill.subtotal * (bill.taxPercent / 100));

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <Pressable onPress={onBack} style={styles.backRow} hitSlop={8}>
        <MaterialIcons name="arrow-back" size={18} color={colors.primary} />
        <Text style={styles.backText}>Back to bills</Text>
      </Pressable>

      {/* Receipt Header Card */}
      <View style={styles.heroCard}>
        <View style={styles.heroTop}>
          <Text style={styles.billId}>{bill.id}</Text>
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
        <Text style={styles.targetTitle}>{bill.target}</Text>
        <Text style={styles.metaText}>
          {bill.targetType} · {bill.time} · {bill.items.reduce((s, i) => s + i.qty, 0)} items
        </Text>
      </View>

      {/* Itemized Breakdown */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Items breakdown</Text>
        {bill.items.map((item, idx) => (
          <View
            key={`${item.id}_${idx}`}
            style={[styles.itemRow, idx > 0 && styles.itemBorder]}
          >
            <View style={styles.itemLeft}>
              <Text style={styles.itemName}>{item.name}</Text>
              <Text style={styles.itemQty}>
                {item.qty} × ₹{item.price}
              </Text>
            </View>
            <Text style={styles.itemTotal}>₹{item.qty * item.price}</Text>
          </View>
        ))}
      </View>

      {/* Summary Totals */}
      <View style={styles.card}>
        <View style={styles.sumRow}>
          <Text style={styles.sumLabel}>Subtotal</Text>
          <Text style={styles.sumMono}>₹{bill.subtotal.toLocaleString()}</Text>
        </View>
        <View style={styles.sumRow}>
          <Text style={styles.sumLabel}>GST ({bill.taxPercent}%)</Text>
          <Text style={styles.sumMono}>₹{taxAmount.toLocaleString()}</Text>
        </View>
        <View style={[styles.sumRow, styles.totalRow]}>
          <Text style={styles.totalLabel}>Grand Total</Text>
          <Text style={styles.totalValue}>₹{bill.total.toLocaleString()}</Text>
        </View>
      </View>

      <View style={styles.actionsRow}>
        <Pressable
          onPress={() => void printBillReceipt(bill)}
          style={({ pressed }) => [
            styles.printBtn,
            pressed && styles.printBtnPressed,
          ]}
        >
          <MaterialIcons name="print" size={18} color={colors.primary} />
          <Text style={styles.printBtnText}>Print bill</Text>
        </Pressable>

        {bill.status !== 'Paid' ? (
          <Pressable
            onPress={() => onMarkPaid(bill.id)}
            style={({ pressed }) => [
              styles.payBtn,
              pressed && styles.payBtnPressed,
            ]}
          >
            <MaterialIcons name="check-circle" size={18} color={colors.onPrimary} />
            <Text style={styles.payBtnText}>Mark as paid</Text>
          </Pressable>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.surface },
  container: { padding: 16, gap: 16, paddingBottom: 108 },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
  backText: { ...typography.labelMd, color: colors.primary },
  heroCard: {
    borderRadius: radii.md,
    backgroundColor: colors.primary,
    padding: 18,
    gap: 6,
    ...shadows.card,
  },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  billId: { ...typography.monoMd, color: colors.onPrimaryContainer },
  statusBadge: { borderRadius: radii.sm, paddingHorizontal: 8, paddingVertical: 3 },
  statusText: { ...typography.labelSm },
  targetTitle: { ...typography.headlineSm, color: colors.onPrimary },
  metaText: { ...typography.bodySm, color: 'rgba(255, 255, 255, 0.84)' },
  card: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 16,
    gap: 10,
    ...shadows.card,
  },
  sectionTitle: { ...typography.titleSm, color: colors.onSurface },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 },
  itemBorder: { borderTopWidth: 1, borderTopColor: colors.surfaceContainer },
  itemLeft: { flex: 1, gap: 2 },
  itemName: { ...typography.bodyMd, color: colors.onSurface },
  itemQty: { ...typography.monoSm, color: colors.onSurfaceVariant },
  itemTotal: { ...typography.monoMd, color: colors.onSurface, fontVariant: ['tabular-nums'] },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sumLabel: { ...typography.bodyMd, color: colors.onSurfaceVariant },
  sumMono: { ...typography.monoMd, color: colors.onSurface, fontVariant: ['tabular-nums'] },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
    paddingTop: 10,
    marginTop: 4,
  },
  totalLabel: { ...typography.titleMd, color: colors.onSurface },
  totalValue: { ...typography.headlineSm, color: colors.primary, fontVariant: ['tabular-nums'] },
  actionsRow: { flexDirection: 'row', gap: 10 },
  printBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.surfaceContainerLowest,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  printBtnPressed: { backgroundColor: colors.surfaceVariant },
  printBtnText: { ...typography.labelLg, color: colors.primary },
  payBtn: {
    flex: 1.2,
    minHeight: 48,
    borderRadius: radii.default,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...shadows.card,
  },
  payBtnPressed: { backgroundColor: colors.primaryContainer },
  payBtnText: { ...typography.labelLg, color: colors.onPrimary },
});
