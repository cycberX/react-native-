import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { colors, radii, shadows, typography } from '../../theme/tokens';

const RECEIPTS = [
  { id: '#INV-2041', table: 'T-07', guest: 'Aisha Khan', amount: '₹2,450', status: 'Paid', time: '21:14' },
  { id: '#INV-2040', table: 'T-02', guest: 'Raghav Menon', amount: '₹1,820', status: 'Paid', time: '20:42' },
  { id: '#INV-2039', table: 'T-04', guest: 'Meera Patel', amount: '₹1,680', status: 'Pending', time: '20:15' },
  { id: '#INV-2038', table: 'T-12', guest: 'Siddharth Rao', amount: '₹960', status: 'Pending', time: '19:58' },
];

export function OwnerBillingScreen() {
  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.summaryRow}>
        <View style={styles.summaryCard}>
          <Text style={styles.sumLabel}>Collected</Text>
          <Text style={[styles.sumVal, { color: colors.success }]}>₹46,280</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.sumLabel}>Pending</Text>
          <Text style={[styles.sumVal, { color: colors.warning }]}>₹2,640</Text>
        </View>
      </View>

      <View style={styles.infoBanner}>
        <MaterialIcons name="cloud-done" size={18} color={colors.primary} />
        <Text style={styles.infoText}>
          Paid sessions automatically archive to Cloudflare D1 and clear from live RTDB after 2 hours.
        </Text>
      </View>

      <Text style={styles.sectionTitle}>Recent folios & receipts</Text>

      <View style={styles.list}>
        {RECEIPTS.map((r) => (
          <View key={r.id} style={styles.card}>
            <View style={styles.left}>
              <Text style={styles.invNo}>{r.id} · {r.table}</Text>
              <Text style={styles.guest}>{r.guest}</Text>
              <Text style={styles.time}>{r.time}</Text>
            </View>
            <View style={styles.right}>
              <Text style={styles.amount}>{r.amount}</Text>
              <View
                style={[
                  styles.badge,
                  r.status === 'Paid'
                    ? { backgroundColor: colors.successContainer }
                    : { backgroundColor: colors.warningContainer },
                ]}
              >
                <Text
                  style={[
                    styles.badgeText,
                    r.status === 'Paid'
                      ? { color: colors.onSuccessContainer }
                      : { color: colors.onWarningContainer },
                  ]}
                >
                  {r.status}
                </Text>
              </View>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.surface },
  container: { padding: 16, gap: 14, paddingBottom: 32 },
  summaryRow: { flexDirection: 'row', gap: 12 },
  summaryCard: {
    flex: 1,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 16,
    gap: 4,
    ...shadows.card,
  },
  sumLabel: { ...typography.labelMd, color: colors.onSurfaceVariant },
  sumVal: { ...typography.headlineSm, fontVariant: ['tabular-nums'] },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: radii.default,
    backgroundColor: colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 12,
  },
  infoText: { ...typography.bodySm, color: colors.onSurfaceVariant, flex: 1 },
  sectionTitle: { ...typography.titleMd, color: colors.onSurface, marginTop: 4 },
  list: { gap: 10 },
  card: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 14,
    ...shadows.card,
  },
  left: { gap: 2 },
  invNo: { ...typography.monoSm, color: colors.primary },
  guest: { ...typography.titleSm, color: colors.onSurface },
  time: { ...typography.monoSm, color: colors.onSurfaceVariant },
  right: { alignItems: 'flex-end', gap: 6 },
  amount: { ...typography.monoMd, color: colors.onSurface, fontVariant: ['tabular-nums'] },
  badge: { borderRadius: radii.sm, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { ...typography.labelSm },
});
