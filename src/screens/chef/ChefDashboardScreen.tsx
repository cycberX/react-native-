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

import { getApiErrorMessage } from '../../api';
import { SessionListSkeleton, SkeletonBox } from '../../components/SkeletonLoader';
import { useRealtime } from '../../context/RealtimeContext';
import { colors, fonts, radii, shadows, spacing } from '../../theme/tokens';

interface ChefDashboardScreenProps {
  hotelId?: string;
  hotelSlug?: string;
  hotelName: string;
  onNavigate: (route: string) => void;
}

function formatTime(iso?: string | null): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function ChefDashboardScreen({
  hotelId,
  hotelSlug,
  hotelName,
  onNavigate,
}: ChefDashboardScreenProps) {
  const { guestSessions, guestSessionsLoading, wsStatus, refreshGuestSessions } = useRealtime();
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchOrders = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      setError(null);
      try {
        await refreshGuestSessions({
          ...(hotelId ? { hotelId } : {}),
          ...(hotelSlug ? { hotelSlug } : {}),
        });
      } catch (err) {
        setError(getApiErrorMessage(err, 'Failed to fetch live kitchen orders.'));
      } finally {
        if (isRefresh) setRefreshing(false);
      }
    },
    [refreshGuestSessions, hotelId, hotelSlug]
  );

  useEffect(() => {
    void fetchOrders(false);
  }, [fetchOrders]);

  const onRefresh = useCallback(() => void fetchOrders(true), [fetchOrders]);

  const stats = useMemo(() => {
    let incoming = 0;
    let preparing = 0;
    let ready = 0;
    let totalActive = 0;
    const queue: Array<{
      orderId: string;
      orderNo: string;
      tableNo: string;
      status: string;
      itemCount: number;
      createdAt: string;
    }> = [];

    for (const session of guestSessions) {
      if (session.sessionStatus !== 'active') continue;
      for (const order of session.orders ?? []) {
        if (order.status === 'ordered' || order.status === 'items_added') {
          incoming += 1;
          totalActive += 1;
          queue.push({
            orderId: order.orderId,
            orderNo: order.orderNo,
            tableNo: session.tableNo || 'Walk-in',
            status: order.status,
            itemCount: order.items.reduce((sum, i) => sum + i.quantity, 0),
            createdAt: order.orderTime || order.createdAt,
          });
        } else if (order.status === 'preparing') {
          preparing += 1;
          totalActive += 1;
          queue.push({
            orderId: order.orderId,
            orderNo: order.orderNo,
            tableNo: session.tableNo || 'Walk-in',
            status: order.status,
            itemCount: order.items.reduce((sum, i) => sum + i.quantity, 0),
            createdAt: order.orderTime || order.createdAt,
          });
        } else if (order.status === 'ready') {
          ready += 1;
        }
      }
    }

    queue.sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''));

    return { incoming, preparing, ready, totalActive, queue: queue.slice(0, 5) };
  }, [guestSessions]);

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
          tintColor={colors.tertiary}
          colors={[colors.tertiary]}
        />
      }
    >
      {/* Kitchen Header Card */}
      <View style={styles.heroCard}>
        <View style={styles.heroRow}>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={styles.heroEyebrow}>
              KITCHEN DISPLAY · {wsStatus === 'connected' ? 'LIVE' : wsStatus.toUpperCase()}
            </Text>
            <Text style={styles.heroTitle}>{hotelName || 'Kitchen Workspace'}</Text>
            <Text style={styles.heroSub}>
              Accept new tickets to start preparing, or reject with a reason.
            </Text>
          </View>
          <View style={styles.heroIconWrap}>
            <MaterialIcons name="soup-kitchen" size={26} color={colors.tertiary} />
          </View>
        </View>
      </View>

      {error ? (
        <Pressable onPress={() => void fetchOrders(false)} style={styles.errorBanner}>
          <MaterialIcons name="error-outline" size={18} color={colors.error} />
          <Text style={styles.errorText}>{error}</Text>
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
      ) : null}

      {/* KPI Grid */}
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
            style={({ pressed }) => [styles.kpiCard, pressed && styles.pressed]}
            onPress={() => onNavigate('chef_orders')}
          >
            <View style={[styles.kpiIcon, { backgroundColor: colors.infoContainer }]}>
              <MaterialIcons name="fiber-new" size={20} color={colors.info} />
            </View>
            <Text style={styles.kpiValue}>{stats.incoming}</Text>
            <Text style={styles.kpiLabel}>Ordered / Added</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.kpiCard, pressed && styles.pressed]}
            onPress={() => onNavigate('chef_orders')}
          >
            <View style={[styles.kpiIcon, { backgroundColor: colors.warningContainer }]}>
              <MaterialIcons name="local-fire-department" size={20} color={colors.warning} />
            </View>
            <Text style={styles.kpiValue}>{stats.preparing}</Text>
            <Text style={styles.kpiLabel}>Preparing</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.kpiCard, pressed && styles.pressed]}
            onPress={() => onNavigate('chef_orders')}
          >
            <View style={[styles.kpiIcon, { backgroundColor: colors.successContainer }]}>
              <MaterialIcons name="check-circle-outline" size={20} color={colors.success} />
            </View>
            <Text style={styles.kpiValue}>{stats.ready}</Text>
            <Text style={styles.kpiLabel}>Ready</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.kpiCard, pressed && styles.pressed]}
            onPress={() => onNavigate('chef_orders')}
          >
            <View style={[styles.kpiIcon, { backgroundColor: colors.surfaceVariant }]}>
              <MaterialIcons name="receipt-long" size={20} color={colors.primary} />
            </View>
            <Text style={styles.kpiValue}>{stats.totalActive}</Text>
            <Text style={styles.kpiLabel}>Active Tickets</Text>
          </Pressable>
        </View>
      )}

      {/* Quick Actions */}
      <Text style={styles.sectionTitle}>Kitchen Shortcuts</Text>
      <View style={styles.shortcutRow}>
        <Pressable
          style={({ pressed }) => [styles.shortcutCard, pressed && styles.pressed]}
          onPress={() => onNavigate('chef_menu')}
        >
          <MaterialIcons name="restaurant-menu" size={22} color={colors.primary} />
          <Text style={styles.shortcutTitle}>Menu Items</Text>
          <Text style={styles.shortcutSub}>Toggle availability</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.shortcutCard, pressed && styles.pressed]}
          onPress={() => onNavigate('chef_categories')}
        >
          <MaterialIcons name="category" size={22} color={colors.secondary} />
          <Text style={styles.shortcutTitle}>Categories</Text>
          <Text style={styles.shortcutSub}>Organize dishes</Text>
        </Pressable>
      </View>

      {/* Live Queue Preview */}
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>Live Kitchen Queue</Text>
        <Pressable onPress={() => onNavigate('chef_orders')}>
          <Text style={styles.sectionLink}>Open KDS</Text>
        </Pressable>
      </View>

      {showSkeleton ? (
        <SessionListSkeleton count={3} />
      ) : stats.queue.length === 0 ? (
        <View style={styles.emptyCard}>
          <MaterialIcons name="done-all" size={28} color={colors.outline} />
          <Text style={styles.emptyTitle}>Kitchen queue is clear</Text>
          <Text style={styles.emptySub}>
            New guest and waiter orders appear here in real time.
          </Text>
        </View>
      ) : (
        <View style={styles.queueList}>
          {stats.queue.map((ticket) => {
            const isAdded = ticket.status === 'items_added';
            const isPrep = ticket.status === 'preparing';
            return (
              <Pressable
                key={ticket.orderId}
                style={({ pressed }) => [styles.queueCard, pressed && styles.pressed]}
                onPress={() => onNavigate('chef_orders')}
              >
                <View style={styles.queueLeft}>
                  <View style={styles.tableBadge}>
                    <Text style={styles.tableBadgeText}>{ticket.tableNo}</Text>
                  </View>
                  <View>
                    <Text style={styles.queueOrderNo}>#{ticket.orderNo}</Text>
                    <Text style={styles.queueMeta}>
                      {ticket.itemCount} item{ticket.itemCount === 1 ? '' : 's'} ·{' '}
                      {formatTime(ticket.createdAt)}
                    </Text>
                  </View>
                </View>

                <View
                  style={[
                    styles.queuePill,
                    {
                      backgroundColor: isPrep
                        ? colors.warningContainer
                        : colors.infoContainer,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.queuePillText,
                      {
                        color: isPrep
                          ? colors.onWarningContainer
                          : colors.onInfoContainer,
                      },
                    ]}
                  >
                    {isAdded ? 'Items Added' : isPrep ? 'Preparing' : 'Ordered'}
                  </Text>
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
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  heroEyebrow: {
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    color: colors.tertiary,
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
    backgroundColor: colors.errorContainer,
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
  shortcutRow: {
    flexDirection: 'row',
    gap: spacing.gutterMd,
  },
  shortcutCard: {
    flex: 1,
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 16,
    gap: 6,
    ...shadows.card,
  },
  shortcutTitle: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.onSurface,
  },
  shortcutSub: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  queueList: {
    gap: 8,
  },
  queueCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 14,
    ...shadows.card,
  },
  queueLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  tableBadge: {
    backgroundColor: colors.tertiary,
    borderRadius: radii.default,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  tableBadgeText: {
    fontFamily: fonts.monoMedium,
    fontSize: 13,
    color: colors.onTertiary,
  },
  queueOrderNo: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.onSurface,
  },
  queueMeta: {
    fontFamily: fonts.mono,
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  queuePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.full,
  },
  queuePillText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 12,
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
  pressed: {
    opacity: 0.88,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.errorContainer,
    borderRadius: radii.default,
    padding: 12,
  },
  errorText: {
    flex: 1,
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
    color: colors.onErrorContainer,
  },
  retryText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    color: colors.primary,
  },
});
