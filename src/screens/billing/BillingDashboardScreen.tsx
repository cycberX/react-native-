import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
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
import { SessionListSkeleton, SkeletonBox } from '../../components/SkeletonLoader';
import { useRealtime } from '../../context/RealtimeContext';
import { colors, fonts, radii, shadows, spacing } from '../../theme/tokens';

interface BillingDashboardScreenProps {
  hotelId?: string;
  hotelSlug?: string;
  hotelName: string;
  onNavigate: (route: string) => void;
}

export function BillingDashboardScreen({
  hotelId,
  hotelSlug,
  hotelName,
  onNavigate,
}: BillingDashboardScreenProps) {
  const {
    guestSessions,
    guestSessionsLoading,
    wsStatus,
    refreshGuestSessions,
    updateGuestPaymentStatus,
  } = useRealtime();

  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busySessionId, setBusySessionId] = useState<string | null>(null);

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
        setError(getApiErrorMessage(err, 'Failed to load billing overview.'));
      } finally {
        if (isRefresh) setRefreshing(false);
      }
    },
    [refreshGuestSessions, hotelId, hotelSlug]
  );

  useEffect(() => {
    void fetchSessions(false);
  }, [fetchSessions]);

  const stats = useMemo(() => {
    let totalOrders = 0;
    let totalRevenue = 0;
    let settledCount = 0;
    let pendingAmount = 0;
    const pendingList = [];

    for (const s of guestSessions) {
      totalOrders += s.orders?.length ?? 0;
      const amt = Number(s.totalAmount) || 0;
      if (s.paymentStatus === 'paid') {
        settledCount += 1;
        totalRevenue += amt;
      } else if (amt > 0 && s.paymentStatus !== 'refunded') {
        pendingAmount += amt;
        pendingList.push(s);
      }
    }

    const gstCollected = Math.round(totalRevenue * 0.05);
    return {
      totalOrders,
      totalRevenue,
      settledCount,
      pendingCount: pendingList.length,
      pendingAmount,
      gstCollected,
      pendingList,
    };
  }, [guestSessions]);

  const handleMarkPaid = async (sessionId: string) => {
    setBusySessionId(sessionId);
    try {
      await updateGuestPaymentStatus(sessionId, {
        paymentStatus: 'paid',
        paymentNote: 'Counter settlement',
      });
    } catch (err) {
      Alert.alert(
        'Payment update failed',
        getApiErrorMessage(err, 'Could not mark bill as paid.')
      );
    } finally {
      setBusySessionId(null);
    }
  };

  const showSkeleton = guestSessionsLoading && guestSessions.length === 0;

  return (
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
      {/* Header Banner */}
      <View style={styles.heroCard}>
        <View style={styles.heroRow}>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={styles.heroEyebrow}>
              BILLING DESK · {wsStatus === 'connected' ? 'LIVE' : wsStatus.toUpperCase()}
            </Text>
            <Text style={styles.heroTitle}>{hotelName || 'Billing Overview'}</Text>
            <Text style={styles.heroSub}>
              Total orders, collected bills, and pending counter settlements.
            </Text>
          </View>
          <View style={styles.heroIconWrap}>
            <MaterialIcons name="account-balance-wallet" size={26} color={colors.secondary} />
          </View>
        </View>
      </View>

      {error ? (
        <Pressable onPress={() => void fetchSessions(false)} style={styles.errorBanner}>
          <MaterialIcons name="error-outline" size={18} color={colors.error} />
          <Text style={styles.errorText}>{error}</Text>
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
      ) : null}

      {/* 4 KPI Cards (matching billing_desk_overview_mobile) */}
      {showSkeleton ? (
        <View style={styles.kpiGrid}>
          {[0, 1, 2, 3].map((k) => (
            <View key={k} style={styles.kpiCard}>
              <SkeletonBox width="55%" height={12} />
              <SkeletonBox width="70%" height={26} style={{ marginTop: 10 }} />
              <SkeletonBox width="50%" height={12} style={{ marginTop: 6 }} />
            </View>
          ))}
        </View>
      ) : (
        <View style={styles.kpiGrid}>
          <Pressable
            style={({ pressed }) => [styles.kpiCard, pressed && styles.pressed]}
            onPress={() => onNavigate('billing_all_bills')}
          >
            <Text style={styles.kpiLabel}>Total Orders</Text>
            <Text style={styles.kpiValue}>{stats.totalOrders}</Text>
            <Text style={styles.kpiSub}>Dine-in &amp; sessions</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.kpiCard, pressed && styles.pressed]}
            onPress={() => onNavigate('billing_records')}
          >
            <Text style={styles.kpiLabel}>Total Bills</Text>
            <Text style={styles.kpiValue}>₹{stats.totalRevenue.toLocaleString()}</Text>
            <Text style={[styles.kpiSub, { color: colors.success }]}>
              {stats.settledCount} settled
            </Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.kpiCard,
              styles.kpiCardWarn,
              pressed && styles.pressed,
            ]}
            onPress={() => onNavigate('billing_all_bills')}
          >
            <Text style={[styles.kpiLabel, { color: colors.onWarningContainer }]}>
              Pending Bills
            </Text>
            <Text style={[styles.kpiValue, { color: colors.warning }]}>
              {stats.pendingCount}
            </Text>
            <Text style={[styles.kpiSub, { color: colors.onWarningContainer }]}>
              ₹{stats.pendingAmount.toLocaleString()} due
            </Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.kpiCard, pressed && styles.pressed]}
            onPress={() => onNavigate('billing_records')}
          >
            <Text style={styles.kpiLabel}>GST (5%)</Text>
            <Text style={styles.kpiValue}>₹{stats.gstCollected.toLocaleString()}</Text>
            <Text style={styles.kpiSub}>Estimated on paid</Text>
          </Pressable>
        </View>
      )}

      {/* Pending Bills Quick Settle Card */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Pending Bills</Text>
          <Pressable onPress={() => onNavigate('billing_all_bills')}>
            <Text style={styles.sectionLink}>View all</Text>
          </Pressable>
        </View>

        {showSkeleton ? (
          <View style={{ padding: 14 }}>
            <SessionListSkeleton count={2} />
          </View>
        ) : stats.pendingList.length === 0 ? (
          <View style={styles.emptyBox}>
            <MaterialIcons name="check-circle-outline" size={28} color={colors.success} />
            <Text style={styles.emptyTitle}>All bills settled</Text>
            <Text style={styles.emptySub}>
              Unpaid guest sessions will appear here in real time.
            </Text>
          </View>
        ) : (
          <View style={styles.pendingList}>
            {stats.pendingList.map((session, idx) => {
              const isBusy = busySessionId === session.sessionId;
              const isLast = idx === stats.pendingList.length - 1;
              return (
                <View
                  key={session.sessionId}
                  style={[styles.pendingRow, !isLast && styles.rowDivider]}
                >
                  <View style={styles.pendingInfo}>
                    <View style={styles.pendingTop}>
                      <Text style={styles.billMono}>
                        {session.orderNo
                          ? `#${session.orderNo}`
                          : `#${session.sessionId.slice(-6).toUpperCase()}`}
                      </Text>
                      <View style={styles.pendingBadge}>
                        <Text style={styles.pendingBadgeText}>
                          {session.paymentStatus === 'partial' ? 'Partial' : 'Pending'}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.pendingMeta}>
                      {session.tableNo || 'Walk-in'} · ₹
                      {(Number(session.totalAmount) || 0).toLocaleString()}
                    </Text>
                  </View>

                  <Pressable
                    disabled={isBusy}
                    onPress={() => void handleMarkPaid(session.sessionId)}
                    style={({ pressed }) => [
                      styles.markPaidBtn,
                      (pressed || isBusy) && styles.pressed,
                    ]}
                  >
                    {isBusy ? (
                      <ActivityIndicator size="small" color={colors.onPrimary} />
                    ) : (
                      <Text style={styles.markPaidText}>Mark paid</Text>
                    )}
                  </Pressable>
                </View>
              );
            })}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  content: { padding: spacing.gutterLg, paddingBottom: 108, gap: spacing.gutterMd },
  heroCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 18,
    ...shadows.card,
  },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroEyebrow: {
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    color: colors.secondary,
    letterSpacing: 0.6,
  },
  heroTitle: { fontFamily: fonts.headline, fontSize: 22, color: colors.onSurface },
  heroSub: { fontFamily: fonts.body, fontSize: 13, color: colors.onSurfaceVariant },
  heroIconWrap: {
    width: 48,
    height: 48,
    borderRadius: radii.md,
    backgroundColor: colors.warningContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.gutterMd },
  kpiCard: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 16,
    gap: 2,
    ...shadows.card,
  },
  kpiCardWarn: {
    borderColor: '#E59B69',
    backgroundColor: '#FFF3EB',
  },
  kpiLabel: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.onSurfaceVariant },
  kpiValue: { fontFamily: fonts.headline, fontSize: 26, color: colors.onSurface, marginTop: 2 },
  kpiSub: { fontFamily: fonts.body, fontSize: 12, color: colors.onSurfaceVariant },
  sectionCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    overflow: 'hidden',
    ...shadows.card,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  sectionTitle: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.onSurface },
  sectionLink: { fontFamily: fonts.bodySemiBold, fontSize: 13, color: colors.primary },
  pendingList: {},
  pendingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: colors.outlineVariant },
  pendingInfo: { flex: 1, gap: 4 },
  pendingTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  billMono: { fontFamily: fonts.monoMedium, fontSize: 13, color: colors.onSurface },
  pendingBadge: {
    backgroundColor: colors.warningContainer,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.sm,
  },
  pendingBadgeText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 11,
    color: colors.onWarningContainer,
  },
  pendingMeta: { fontFamily: fonts.body, fontSize: 13, color: colors.onSurfaceVariant },
  markPaidBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.default,
    paddingHorizontal: 14,
    paddingVertical: 9,
    minWidth: 88,
    alignItems: 'center',
  },
  markPaidText: { fontFamily: fonts.bodySemiBold, fontSize: 12, color: colors.onPrimary },
  emptyBox: { padding: 24, alignItems: 'center', gap: 6 },
  emptyTitle: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.onSurface },
  emptySub: { fontFamily: fonts.body, fontSize: 13, color: colors.onSurfaceVariant, textAlign: 'center' },
  pressed: { opacity: 0.85 },
});
