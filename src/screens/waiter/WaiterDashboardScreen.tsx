import React, { useCallback, useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { SessionListSkeleton, SkeletonBox } from '../../components/SkeletonLoader';
import { useRealtime } from '../../context/RealtimeContext';
import { getMealServiceLabel } from '../../lib/tableStatus';
import { colors, fonts, radii, shadows, spacing } from '../../theme/tokens';

interface WaiterDashboardScreenProps {
  hotelName: string;
  totalTables: number;
  onNavigate: (route: string) => void;
}

export function WaiterDashboardScreen({
  hotelName,
  totalTables,
  onNavigate,
}: WaiterDashboardScreenProps) {
  const { guestSessions, guestSessionsLoading, wsStatus, refreshGuestSessions } = useRealtime();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshGuestSessions();
    } finally {
      setRefreshing(false);
    }
  }, [refreshGuestSessions]);

  const metrics = useMemo(() => {
    const activeSessions = guestSessions.filter((s) => s.sessionStatus === 'active');
    let orderedOrPreparing = 0;
    let readyToPass = 0;
    let totalOrders = 0;
    let pendingCalls = 0;
    const readyList: Array<{
      sessionId: string;
      orderId: string;
      orderNo: string;
      tableNo: string;
      itemCount: number;
      subtotal: number;
    }> = [];

    for (const session of activeSessions) {
      if (session.waiterCall?.status === 'pending') {
        pendingCalls += 1;
      }
      const orders = session.orders ?? [];
      totalOrders += orders.length;
      for (const order of orders) {
        if (
          order.status === 'ordered' ||
          order.status === 'items_added' ||
          order.status === 'preparing'
        ) {
          orderedOrPreparing += 1;
        } else if (order.status === 'ready') {
          readyToPass += 1;
          readyList.push({
            sessionId: session.sessionId,
            orderId: order.orderId,
            orderNo: order.orderNo,
            tableNo: session.tableNo || 'Walk-in',
            itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
            subtotal: order.subtotal,
          });
        }
      }
    }

    return {
      activeSessionsCount: activeSessions.length,
      orderedOrPreparing,
      readyToPass,
      totalOrders,
      pendingCalls,
      readyList,
    };
  }, [guestSessions]);

  const mealLabel = getMealServiceLabel();
  const showSkeleton = guestSessionsLoading && guestSessions.length === 0;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void onRefresh()}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
    >
      {/* Welcome Banner */}
      <View style={styles.heroCard}>
        <View style={styles.heroTopRow}>
          <View style={styles.heroTextCol}>
            <Text style={styles.heroEyebrow}>
              {mealLabel.toUpperCase()} SERVICE · {wsStatus === 'connected' ? 'LIVE' : wsStatus.toUpperCase()}
            </Text>
            <Text style={styles.heroTitle}>{hotelName || 'Floor Service'}</Text>
            <Text style={styles.heroSub}>
              {totalTables > 0
                ? `${totalTables} dining tables configured on floor`
                : 'Pull down to refresh live floor activity'}
            </Text>
          </View>
          <View style={styles.heroIconWrap}>
            <MaterialIcons name="room-service" size={26} color={colors.primary} />
          </View>
        </View>
      </View>

      {/* 4 Required KPI Cards */}
      {showSkeleton ? (
        <View style={styles.kpiGrid}>
          {[0, 1, 2, 3].map((k) => (
            <View key={k} style={styles.kpiCard}>
              <SkeletonBox width={36} height={36} borderRadius={radii.default} />
              <SkeletonBox width="45%" height={26} style={{ marginTop: 10 }} />
              <SkeletonBox width="75%" height={13} style={{ marginTop: 6 }} />
            </View>
          ))}
        </View>
      ) : (
        <View style={styles.kpiGrid}>
          <Pressable
            style={({ pressed }) => [styles.kpiCard, pressed && styles.cardPressed]}
            onPress={() => onNavigate('waiter_tables')}
          >
            <View style={[styles.kpiIcon, { backgroundColor: colors.surfaceVariant }]}>
              <MaterialIcons name="table-restaurant" size={20} color={colors.primary} />
            </View>
            <Text style={styles.kpiValue}>{metrics.activeSessionsCount}</Text>
            <Text style={styles.kpiLabel}>Active Sessions</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.kpiCard, pressed && styles.cardPressed]}
            onPress={() => onNavigate('waiter_orders')}
          >
            <View style={[styles.kpiIcon, { backgroundColor: colors.warningContainer }]}>
              <MaterialIcons name="local-fire-department" size={20} color={colors.warning} />
            </View>
            <Text style={styles.kpiValue}>{metrics.orderedOrPreparing}</Text>
            <Text style={styles.kpiLabel}>Ordered / Preparing</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.kpiCard, pressed && styles.cardPressed]}
            onPress={() => onNavigate('waiter_orders')}
          >
            <View style={[styles.kpiIcon, { backgroundColor: colors.successContainer }]}>
              <MaterialIcons name="check-circle-outline" size={20} color={colors.success} />
            </View>
            <Text style={styles.kpiValue}>{metrics.readyToPass}</Text>
            <Text style={styles.kpiLabel}>Ready to Pass</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.kpiCard, pressed && styles.cardPressed]}
            onPress={() => onNavigate('waiter_orders')}
          >
            <View style={[styles.kpiIcon, { backgroundColor: colors.infoContainer }]}>
              <MaterialIcons name="receipt-long" size={20} color={colors.info} />
            </View>
            <Text style={styles.kpiValue}>{metrics.totalOrders}</Text>
            <Text style={styles.kpiLabel}>Total Orders</Text>
          </Pressable>
        </View>
      )}

      {/* Quick Actions */}
      <Text style={styles.sectionTitle}>Quick Access</Text>
      <View style={styles.actionList}>
        <Pressable
          style={({ pressed }) => [styles.actionRow, pressed && styles.cardPressed]}
          onPress={() => onNavigate('waiter_tables')}
        >
          <View style={[styles.actionIcon, { backgroundColor: colors.surfaceVariant }]}>
            <MaterialIcons name="grid-view" size={22} color={colors.primary} />
          </View>
          <View style={styles.actionBody}>
            <Text style={styles.actionTitle}>Live Tables</Text>
            <Text style={styles.actionSub}>
              View table statuses, update state & take orders
            </Text>
          </View>
          <MaterialIcons name="chevron-right" size={22} color={colors.outline} />
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.actionRow, pressed && styles.cardPressed]}
          onPress={() => onNavigate('waiter_orders')}
        >
          <View style={[styles.actionIcon, { backgroundColor: colors.infoContainer }]}>
            <MaterialIcons name="room-service" size={22} color={colors.info} />
          </View>
          <View style={styles.actionBody}>
            <Text style={styles.actionTitle}>Live Orders</Text>
            <Text style={styles.actionSub}>
              Track active kitchen items & serve ready plates
            </Text>
          </View>
          <View style={styles.actionRight}>
            {metrics.readyToPass > 0 && (
              <View style={styles.greenPill}>
                <Text style={styles.greenPillText}>{metrics.readyToPass} ready</Text>
              </View>
            )}
            <MaterialIcons name="chevron-right" size={22} color={colors.outline} />
          </View>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.actionRow, pressed && styles.cardPressed]}
          onPress={() => onNavigate('waiter_calls')}
        >
          <View
            style={[
              styles.actionIcon,
              {
                backgroundColor:
                  metrics.pendingCalls > 0 ? colors.errorContainer : colors.surfaceContainerHigh,
              },
            ]}
          >
            <MaterialIcons
              name="notifications-active"
              size={22}
              color={metrics.pendingCalls > 0 ? colors.error : colors.onSurfaceVariant}
            />
          </View>
          <View style={styles.actionBody}>
            <Text style={styles.actionTitle}>Waiter Calls</Text>
            <Text style={styles.actionSub}>
              {metrics.pendingCalls > 0
                ? `${metrics.pendingCalls} table(s) waiting for assistance`
                : 'No pending table calls right now'}
            </Text>
          </View>
          <View style={styles.actionRight}>
            {metrics.pendingCalls > 0 && (
              <View style={styles.errorPill}>
                <Text style={styles.errorPillText}>{metrics.pendingCalls}</Text>
              </View>
            )}
            <MaterialIcons name="chevron-right" size={22} color={colors.outline} />
          </View>
        </Pressable>
      </View>

      {/* Ready to Pass Highlight */}
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>Ready to Pass</Text>
        <Pressable onPress={() => onNavigate('waiter_orders')}>
          <Text style={styles.sectionLink}>View all orders</Text>
        </Pressable>
      </View>

      {showSkeleton ? (
        <SessionListSkeleton count={2} />
      ) : metrics.readyList.length === 0 ? (
        <View style={styles.emptyCard}>
          <MaterialIcons name="done-all" size={28} color={colors.outline} />
          <Text style={styles.emptyTitle}>All caught up</Text>
          <Text style={styles.emptySub}>
            Orders marked ready by the kitchen will appear here immediately.
          </Text>
        </View>
      ) : (
        <View style={styles.readyList}>
          {metrics.readyList.map((item) => (
            <Pressable
              key={item.orderId}
              style={({ pressed }) => [styles.readyCard, pressed && styles.cardPressed]}
              onPress={() => onNavigate('waiter_orders')}
            >
              <View style={styles.readyLeft}>
                <View style={styles.tableBadge}>
                  <Text style={styles.tableBadgeText}>{item.tableNo}</Text>
                </View>
                <View>
                  <Text style={styles.readyOrderNo}>#{item.orderNo}</Text>
                  <Text style={styles.readyMeta}>
                    {item.itemCount} item{item.itemCount === 1 ? '' : 's'} · ₹{item.subtotal.toFixed(0)}
                  </Text>
                </View>
              </View>
              <View style={styles.greenPill}>
                <Text style={styles.greenPillText}>Serve</Text>
              </View>
            </Pressable>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  content: {
    padding: spacing.gutterLg,
    paddingBottom: 108,
    gap: spacing.gutterMd,
  },
  heroCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 18,
    ...shadows.card,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  heroTextCol: {
    flex: 1,
    gap: 3,
  },
  heroEyebrow: {
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    color: colors.primary,
    letterSpacing: 0.6,
  },
  heroTitle: {
    fontFamily: fonts.headline,
    fontSize: 22,
    color: colors.onSurface,
  },
  heroSub: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.onSurfaceVariant,
  },
  heroIconWrap: {
    width: 48,
    height: 48,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.gutterMd,
  },
  kpiCard: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 16,
    ...shadows.card,
  },
  cardPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  kpiIcon: {
    width: 36,
    height: 36,
    borderRadius: radii.default,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  kpiValue: {
    fontFamily: fonts.headline,
    fontSize: 28,
    color: colors.onSurface,
    lineHeight: 32,
  },
  kpiLabel: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
    color: colors.onSurfaceVariant,
    marginTop: 4,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  sectionTitle: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 15,
    color: colors.onSurface,
    marginTop: 4,
  },
  sectionLink: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    color: colors.primary,
  },
  actionList: {
    gap: spacing.gutterSm,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 14,
    ...shadows.card,
  },
  actionIcon: {
    width: 44,
    height: 44,
    borderRadius: radii.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBody: {
    flex: 1,
    gap: 2,
  },
  actionTitle: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 15,
    color: colors.onSurface,
  },
  actionSub: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  actionRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  greenPill: {
    backgroundColor: colors.successContainer,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.full,
  },
  greenPillText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 12,
    color: colors.onSuccessContainer,
  },
  errorPill: {
    backgroundColor: colors.error,
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorPillText: {
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    color: colors.onError,
  },
  emptyCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 24,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 15,
    color: colors.onSurface,
  },
  emptySub: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.onSurfaceVariant,
    textAlign: 'center',
  },
  readyList: {
    gap: spacing.gutterSm,
  },
  readyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.success,
    padding: 14,
    ...shadows.card,
  },
  readyLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  tableBadge: {
    backgroundColor: colors.primary,
    borderRadius: radii.default,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  tableBadgeText: {
    fontFamily: fonts.monoMedium,
    fontSize: 13,
    color: colors.onPrimary,
  },
  readyOrderNo: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.onSurface,
  },
  readyMeta: {
    fontFamily: fonts.mono,
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
});
