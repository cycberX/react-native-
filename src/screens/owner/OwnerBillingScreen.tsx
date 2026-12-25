import React from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { colors, radii, shadows, typography } from '../../theme/tokens';

const SUBSCRIPTION_INVOICES = [
  {
    id: '#SD-2026-12',
    plan: 'Pro Multi-Property (3 Hotels)',
    period: 'Dec 1 – Dec 31, 2026',
    amount: '₹5,997',
    status: 'Paid',
  },
  {
    id: '#SD-2026-11',
    plan: 'Pro Multi-Property (3 Hotels)',
    period: 'Nov 1 – Nov 30, 2026',
    amount: '₹5,997',
    status: 'Paid',
  },
  {
    id: '#SD-2026-10',
    plan: 'Pro Multi-Property (2 Hotels)',
    period: 'Oct 1 – Oct 31, 2026',
    amount: '₹3,998',
    status: 'Paid',
  },
];

export function OwnerBillingScreen() {
  const handleManagePlan = () => {
    Alert.alert('Subscription plan', 'Plan management & Razorpay/Stripe checkout coming soon.');
  };

  const handleDownloadInvoice = (invoiceId: string) => {
    Alert.alert('Download invoice', `Invoice ${invoiceId} PDF will be downloaded.`);
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* Active Software Plan Card */}
      <View style={styles.planCard}>
        <View style={styles.planTop}>
          <View style={styles.planTag}>
            <Text style={styles.planTagText}>ACTIVE PLAN</Text>
          </View>
          <View style={styles.statusPill}>
            <View style={styles.statusDot} />
            <Text style={styles.statusText}>Paid</Text>
          </View>
        </View>

        <Text style={styles.planName}>Socialdine Pro</Text>
        <Text style={styles.planSub}>Multi-Property Hospitality Suite</Text>

        <View style={styles.priceRow}>
          <Text style={styles.priceValue}>₹5,997</Text>
          <Text style={styles.priceCycle}>/ month · 3 properties (₹1,999 each)</Text>
        </View>

        <View style={styles.planMeta}>
          <MaterialIcons name="event" size={16} color={colors.onPrimaryContainer} />
          <Text style={styles.planMetaText}>Next renewal: Jan 1, 2027</Text>
        </View>

        <Pressable onPress={handleManagePlan} style={styles.manageBtn}>
          <Text style={styles.manageBtnText}>Manage subscription</Text>
        </Pressable>
      </View>

      {/* Included Features */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Included in your software plan</Text>
        {[
          'Unlimited staff accounts & attendance tracking',
          'Real-time WebSocket orders & waiter call alerts',
          'Menu categories, items & Valkey fast caching',
          'Cloudflare D1 automatic archive & billing logs',
        ].map((feat) => (
          <View key={feat} style={styles.featRow}>
            <MaterialIcons name="check-circle" size={16} color={colors.success} />
            <Text style={styles.featText}>{feat}</Text>
          </View>
        ))}
      </View>

      {/* Payment Method */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Payment method</Text>
        <View style={styles.paymentRow}>
          <View style={styles.cardIconBox}>
            <MaterialIcons name="credit-card" size={20} color={colors.primary} />
          </View>
          <View style={styles.paymentMeta}>
            <Text style={styles.paymentTitle}>HDFC Corporate Visa •••• 4821</Text>
            <Text style={styles.paymentSub}>Auto-pay enabled · Expires 09/2028</Text>
          </View>
        </View>
      </View>

      {/* Software Invoice History */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Software billing invoices</Text>
        <View style={styles.list}>
          {SUBSCRIPTION_INVOICES.map((inv) => (
            <View key={inv.id} style={styles.invCard}>
              <View style={styles.invLeft}>
                <Text style={styles.invNo}>{inv.id}</Text>
                <Text style={styles.invPlan}>{inv.plan}</Text>
                <Text style={styles.invPeriod}>{inv.period}</Text>
              </View>
              <View style={styles.invRight}>
                <Text style={styles.invAmount}>{inv.amount}</Text>
                <View style={styles.paidBadge}>
                  <Text style={styles.paidBadgeText}>{inv.status}</Text>
                </View>
                <Pressable onPress={() => handleDownloadInvoice(inv.id)} hitSlop={6}>
                  <MaterialIcons name="download" size={18} color={colors.primary} />
                </Pressable>
              </View>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.surface },
  container: { padding: 16, gap: 16, paddingBottom: 108 },
  planCard: {
    borderRadius: radii.md,
    backgroundColor: colors.primary,
    padding: 18,
    gap: 10,
    ...shadows.card,
  },
  planTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  planTag: {
    backgroundColor: colors.primaryContainer,
    borderRadius: radii.sm,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  planTagText: { ...typography.monoSm, fontSize: 10, color: colors.onPrimaryContainer },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: radii.sm,
    backgroundColor: colors.successContainer,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  statusDot: { width: 5, height: 5, borderRadius: radii.full, backgroundColor: colors.success },
  statusText: { ...typography.labelSm, color: colors.onSuccessContainer },
  planName: { ...typography.headlineSm, color: colors.onPrimary, marginTop: 2 },
  planSub: { ...typography.bodySm, color: 'rgba(255, 255, 255, 0.8)' },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, flexWrap: 'wrap', marginTop: 4 },
  priceValue: { ...typography.headlineLgMobile, color: colors.onPrimary, fontVariant: ['tabular-nums'] },
  priceCycle: { ...typography.bodySm, color: colors.onPrimaryContainer },
  planMeta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  planMetaText: { ...typography.labelSm, color: colors.onPrimaryContainer },
  manageBtn: {
    marginTop: 8,
    minHeight: 42,
    borderRadius: radii.default,
    backgroundColor: colors.surfaceContainerLowest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  manageBtnText: { ...typography.labelLg, color: colors.primary },
  card: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 16,
    gap: 10,
    ...shadows.card,
  },
  section: { gap: 10 },
  sectionTitle: { ...typography.titleSm, color: colors.onSurface },
  featRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  featText: { ...typography.bodySm, color: colors.onSurfaceVariant, flex: 1 },
  paymentRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardIconBox: {
    width: 40,
    height: 40,
    borderRadius: radii.default,
    backgroundColor: colors.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paymentMeta: { flex: 1, gap: 2 },
  paymentTitle: { ...typography.labelLg, color: colors.onSurface },
  paymentSub: { ...typography.bodySm, color: colors.onSurfaceVariant },
  list: { gap: 10 },
  invCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 14,
    gap: 10,
    ...shadows.card,
  },
  invLeft: { flex: 1, gap: 2 },
  invNo: { ...typography.monoSm, color: colors.primary },
  invPlan: { ...typography.titleSm, color: colors.onSurface },
  invPeriod: { ...typography.labelSm, color: colors.onSurfaceVariant },
  invRight: { alignItems: 'flex-end', gap: 6 },
  invAmount: { ...typography.monoMd, color: colors.onSurface, fontVariant: ['tabular-nums'] },
  paidBadge: { borderRadius: radii.sm, backgroundColor: colors.successContainer, paddingHorizontal: 8, paddingVertical: 2 },
  paidBadgeText: { ...typography.labelSm, color: colors.onSuccessContainer },
});
