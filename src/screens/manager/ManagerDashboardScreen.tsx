import React, { useCallback, useEffect, useState } from 'react';
import {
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
  type GuestSessionRecord,
} from '../../api';
import { SkeletonBox } from '../../components/SkeletonLoader';
import { colors, radii, shadows, typography } from '../../theme/tokens';

interface ManagerDashboardScreenProps {
  hotelId: string;
  hotelName?: string;
  totalTables?: number;
  totalRooms?: number;
  onNavigate: (routeKey: string) => void;
}

export function ManagerDashboardScreen({
  hotelId,
  hotelName = 'Hotel Workspace',
  totalTables = 0,
  totalRooms = 0,
  onNavigate,
}: ManagerDashboardScreenProps) {
  const [staffCount, setStaffCount] = useState(0);
  const [sessions, setSessions] = useState<GuestSessionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboard = useCallback(
    async (isRefresh = false) => {
      if (!hotelId) {
        setLoading(false);
        return;
      }
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      try {
        const [staffRes, sessionRes] = await Promise.allSettled([
          apiRegistry.staff.list({ hotelId }),
          apiRegistry.guestSessions.list({ hotelId }),
        ]);
        if (staffRes.status === 'fulfilled') {
          setStaffCount(staffRes.value.data?.length ?? 0);
        }
        if (sessionRes.status === 'fulfilled') {
          setSessions(sessionRes.value.data?.sessions ?? []);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [hotelId]
  );

  useEffect(() => {
    void loadDashboard(false);
  }, [loadDashboard]);

  const activeSessions = sessions.filter((s) => s.sessionStatus === 'active');
  const sessionRevenue = sessions.reduce((sum, s) => sum + (s.totalAmount || 0), 0);

  const kpis = [
    {
      label: 'Total Staff',
      value: String(staffCount),
      meta: 'Active team',
      icon: 'groups' as const,
      bg: colors.surfaceVariant,
      fg: colors.primary,
      route: 'manager_staff',
    },
    {
      label: 'Live Orders',
      value: String(activeSessions.length),
      meta: `${sessions.length} total sessions`,
      icon: 'room-service' as const,
      bg: colors.warningContainer,
      fg: colors.onWarningContainer,
      route: 'manager_bills',
    },
    {
      label: 'Tables & Rooms',
      value: `${totalTables} / ${totalRooms}`,
      meta: 'Configured capacity',
      icon: 'table-restaurant' as const,
      bg: colors.infoContainer,
      fg: colors.onInfoContainer,
      route: 'manager_qr',
    },
    {
      label: 'Session Revenue',
      value: `₹${sessionRevenue.toLocaleString()}`,
      meta: 'From live sessions',
      icon: 'payments' as const,
      bg: colors.successContainer,
      fg: colors.onSuccessContainer,
      route: 'manager_bills',
    },
  ];

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void loadDashboard(true)}
          colors={[colors.primary]}
          tintColor={colors.primary}
        />
      }
    >
      <View style={styles.heroCard}>
        <Text style={styles.heroEyebrow}>{hotelName.toUpperCase()}</Text>
        <Text style={styles.heroTitle}>Manager Overview</Text>
        <Text style={styles.heroSub}>
          Live floor capacity, active orders, staff roster, and session revenue.
        </Text>
      </View>

      {loading ? (
        <View style={styles.kpiGrid}>
          {[1, 2, 3, 4].map((k) => (
            <View key={k} style={styles.kpiCard}>
              <SkeletonBox width="60%" height={12} />
              <SkeletonBox width="45%" height={24} />
              <SkeletonBox width="70%" height={11} />
            </View>
          ))}
        </View>
      ) : (
        <View style={styles.kpiGrid}>
          {kpis.map((kpi) => (
            <Pressable
              key={kpi.label}
              onPress={() => onNavigate(kpi.route)}
              style={({ pressed }) => [styles.kpiCard, pressed && styles.cardPressed]}
            >
              <View style={styles.kpiHeader}>
                <Text style={styles.kpiLabel}>{kpi.label}</Text>
                <View style={[styles.kpiIconBox, { backgroundColor: kpi.bg }]}>
                  <MaterialIcons name={kpi.icon} size={16} color={kpi.fg} />
                </View>
              </View>
              <Text style={styles.kpiValue}>{kpi.value}</Text>
              <Text style={styles.kpiMeta}>{kpi.meta}</Text>
            </Pressable>
          ))}
        </View>
      )}

      {/* Live Orders Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Live orders</Text>
          <Pressable onPress={() => onNavigate('manager_bills')} hitSlop={8}>
            <Text style={styles.linkText}>View bills →</Text>
          </Pressable>
        </View>

        {activeSessions.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>No active guest orders right now.</Text>
          </View>
        ) : (
          <View style={styles.listGap}>
            {activeSessions.slice(0, 5).map((s) => (
              <Pressable
                key={s.sessionId}
                onPress={() => onNavigate('manager_bills')}
                style={({ pressed }) => [styles.orderCard, pressed && styles.cardPressed]}
              >
                <View style={styles.orderTop}>
                  <View style={styles.orderLeft}>
                    <Text style={styles.orderNo}>
                      {s.orderNo || s.sessionId.slice(0, 8)} · {s.tableNo || 'Table'}
                    </Text>
                    <Text style={styles.orderItems} numberOfLines={1}>
                      {s.orders?.length || 0} order(s) · {s.paymentStatus}
                    </Text>
                  </View>
                  <Text style={styles.orderAmount}>₹{(s.totalAmount || 0).toLocaleString()}</Text>
                </View>
                <View style={styles.statusBadge}>
                  <Text style={styles.statusText}>
                    {String(s.orderStatus || 'pending').replace('_', ' ')}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>
        )}
      </View>

      {/* Table Status Section */}
      {totalTables > 0 ? (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Table status</Text>
            <Pressable onPress={() => onNavigate('manager_qr')} hitSlop={8}>
              <Text style={styles.linkText}>QR codes →</Text>
            </Pressable>
          </View>

          <View style={styles.tableGrid}>
            {Array.from({ length: Math.min(totalTables, 12) }).map((_, i) => {
              const code = `T-${String(i + 1).padStart(2, '0')}`;
              const match = activeSessions.find(
                (s) => (s.tableNo || '').toUpperCase().includes(code)
              );
              const occupied = Boolean(match);
              return (
                <Pressable
                  key={code}
                  onPress={() => onNavigate('manager_bills')}
                  style={[
                    styles.tableTile,
                    {
                      backgroundColor: occupied
                        ? colors.warningContainer
                        : colors.successContainer,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.tableCode,
                      { color: occupied ? colors.onWarningContainer : colors.onSuccessContainer },
                    ]}
                  >
                    {code}
                  </Text>
                  <Text
                    style={[
                      styles.tableState,
                      { color: occupied ? colors.onWarningContainer : colors.onSuccessContainer },
                    ]}
                  >
                    {occupied ? 'Active' : 'Free'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.surface },
  container: { padding: 16, gap: 18, paddingBottom: 108 },
  heroCard: {
    borderRadius: radii.md,
    backgroundColor: colors.primary,
    padding: 18,
    gap: 6,
    ...shadows.card,
  },
  heroEyebrow: { ...typography.monoSm, color: colors.onPrimaryContainer, letterSpacing: 0.8 },
  heroTitle: { ...typography.headlineSm, color: colors.onPrimary },
  heroSub: { ...typography.bodySm, color: 'rgba(255, 255, 255, 0.84)' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  kpiCard: {
    flexBasis: '47%',
    flexGrow: 1,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 14,
    gap: 6,
    ...shadows.card,
  },
  cardPressed: { backgroundColor: colors.surfaceContainerLow },
  kpiHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  kpiLabel: { ...typography.labelMd, color: colors.onSurfaceVariant, flex: 1 },
  kpiIconBox: { width: 28, height: 28, borderRadius: radii.sm, alignItems: 'center', justifyContent: 'center' },
  kpiValue: { ...typography.headlineSm, color: colors.onSurface, fontVariant: ['tabular-nums'] },
  kpiMeta: { ...typography.labelSm, color: colors.onSurfaceVariant },
  section: { gap: 10 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { ...typography.titleMd, color: colors.onSurface },
  linkText: { ...typography.labelMd, color: colors.primary },
  emptyCard: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 18,
    alignItems: 'center',
  },
  emptyText: { ...typography.bodySm, color: colors.onSurfaceVariant },
  listGap: { gap: 10 },
  orderCard: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 14,
    gap: 8,
    ...shadows.card,
  },
  orderTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  orderLeft: { flex: 1, gap: 2 },
  orderNo: { ...typography.monoSm, color: colors.primary },
  orderItems: { ...typography.bodySm, color: colors.onSurface },
  orderAmount: { ...typography.monoMd, color: colors.onSurface, fontVariant: ['tabular-nums'] },
  statusBadge: {
    alignSelf: 'flex-start',
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceVariant,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  statusText: { ...typography.labelSm, color: colors.primary, textTransform: 'capitalize' },
  tableGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tableTile: {
    flexBasis: '22%',
    flexGrow: 1,
    minWidth: 74,
    borderRadius: radii.default,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 2,
  },
  tableCode: { ...typography.monoMd },
  tableState: { ...typography.labelSm, fontSize: 10 },
});
