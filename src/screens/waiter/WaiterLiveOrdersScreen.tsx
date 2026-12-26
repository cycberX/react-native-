import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import {
  getApiErrorMessage,
  type GuestOrderRecord,
  type GuestOrderStatus,
  type GuestSessionRecord,
} from '../../api';
import { SessionListSkeleton } from '../../components/SkeletonLoader';
import { useRealtime } from '../../context/RealtimeContext';
import { colors, fonts, radii, shadows, spacing } from '../../theme/tokens';

type FilterTab =
  | 'all'
  | 'ordered'
  | 'items_added'
  | 'preparing'
  | 'ready'
  | 'served'
  | 'rejected';

interface FlattenedOrder {
  session: GuestSessionRecord;
  order: GuestOrderRecord;
}

const STATUS_SECTIONS: Array<{
  key: Exclude<FilterTab, 'all'>;
  label: string;
  bg: string;
  fg: string;
}> = [
  { key: 'ordered', label: 'Ordered', bg: colors.infoContainer, fg: colors.onInfoContainer },
  { key: 'items_added', label: 'Items Added', bg: colors.secondaryContainer, fg: colors.onSecondaryContainer },
  { key: 'preparing', label: 'Preparing', bg: colors.warningContainer, fg: colors.onWarningContainer },
  { key: 'ready', label: 'Ready', bg: colors.successContainer, fg: colors.onSuccessContainer },
  { key: 'served', label: 'Served', bg: colors.surfaceVariant, fg: colors.primary },
  { key: 'rejected', label: 'Rejected', bg: colors.errorContainer, fg: colors.onErrorContainer },
];

function matchesOrderFilter(order: GuestOrderRecord, key: Exclude<FilterTab, 'all'>): boolean {
  if (key === 'served') return order.status === 'served' || order.status === 'completed';
  if (key === 'rejected') return order.status === 'rejected' || order.status === 'cancelled';
  return order.status === key;
}

function getStatusBadge(status: GuestOrderStatus): { bg: string; fg: string; label: string } {
  switch (status) {
    case 'ordered':
      return { bg: colors.infoContainer, fg: colors.onInfoContainer, label: 'Ordered' };
    case 'items_added':
      return { bg: colors.infoContainer, fg: colors.onInfoContainer, label: 'Items Added' };
    case 'preparing':
      return { bg: colors.warningContainer, fg: colors.onWarningContainer, label: 'Preparing' };
    case 'ready':
      return { bg: colors.successContainer, fg: colors.onSuccessContainer, label: 'Ready' };
    case 'served':
    case 'completed':
      return { bg: colors.surfaceVariant, fg: colors.primary, label: 'Served' };
    case 'rejected':
    case 'cancelled':
      return { bg: colors.errorContainer, fg: colors.onErrorContainer, label: status };
    default:
      return { bg: colors.surfaceContainerHigh, fg: colors.onSurfaceVariant, label: status };
  }
}

function formatTime(iso?: string | null): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function WaiterLiveOrdersScreen() {
  const {
    guestSessions,
    guestSessionsLoading,
    refreshGuestSessions,
    updateGuestOrderStatus,
  } = useRealtime();

  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<FilterTab>('all');
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [detailTarget, setDetailTarget] = useState<FlattenedOrder | null>(null);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshGuestSessions();
    } finally {
      setRefreshing(false);
    }
  }, [refreshGuestSessions]);

  const allOrders = useMemo<FlattenedOrder[]>(() => {
    const rows: FlattenedOrder[] = [];
    for (const session of guestSessions) {
      if (session.sessionStatus !== 'active') continue;
      for (const order of session.orders ?? []) {
        rows.push({ session, order });
      }
    }
    return rows.sort((a, b) =>
      (b.order.createdAt || '').localeCompare(a.order.createdAt || '')
    );
  }, [guestSessions]);

  const statusCounts = useMemo(() => {
    const counts: Record<FilterTab, number> = {
      all: allOrders.length,
      ordered: 0,
      items_added: 0,
      preparing: 0,
      ready: 0,
      served: 0,
      rejected: 0,
    };
    for (const { order } of allOrders) {
      for (const sec of STATUS_SECTIONS) {
        if (matchesOrderFilter(order, sec.key)) {
          counts[sec.key] += 1;
        }
      }
    }
    return counts;
  }, [allOrders]);

  const filteredOrders = useMemo(() => {
    if (filter === 'all') return allOrders;
    return allOrders.filter(({ order }) => matchesOrderFilter(order, filter));
  }, [allOrders, filter]);

  const handleUpdateStatus = async (
    sessionId: string,
    orderId: string,
    nextStatus: GuestOrderStatus
  ) => {
    setBusyOrderId(orderId);
    try {
      await updateGuestOrderStatus(sessionId, orderId, { status: nextStatus });
    } catch (err) {
      Alert.alert(
        'Status update failed',
        getApiErrorMessage(err, 'Could not update order status.')
      );
    } finally {
      setBusyOrderId(null);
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
          onRefresh={() => void onRefresh()}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
    >
      {/* Filter Pills (Status-wise + All with live counts) */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        <Pressable
          onPress={() => setFilter('all')}
          style={[styles.filterPill, filter === 'all' && styles.filterPillActive]}
        >
          <Text style={[styles.filterText, filter === 'all' && styles.filterTextActive]}>
            All ({statusCounts.all})
          </Text>
        </Pressable>
        {STATUS_SECTIONS.map((tab) => {
          const active = filter === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => setFilter(tab.key)}
              style={[styles.filterPill, active && styles.filterPillActive]}
            >
              <Text style={[styles.filterText, active && styles.filterTextActive]}>
                {tab.label} ({statusCounts[tab.key]})
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {showSkeleton ? (
        <SessionListSkeleton count={4} />
      ) : filteredOrders.length === 0 ? (
        <View style={styles.emptyCard}>
          <MaterialIcons name="room-service" size={32} color={colors.outline} />
          <Text style={styles.emptyTitle}>No live orders</Text>
          <Text style={styles.emptySub}>
            Orders placed by guests or waiters will stream here in real time.
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {filteredOrders.map((row) => {
            const { session, order } = row;
            const badge = getStatusBadge(order.status);
            const isBusy = busyOrderId === order.orderId;
            return (
              <Pressable
                key={order.orderId}
                onPress={() => setDetailTarget(row)}
                style={({ pressed }) => [styles.orderCard, pressed && styles.cardPressed]}
              >
                {/* Header */}
                <View style={styles.orderHeader}>
                  <View style={styles.orderHeaderLeft}>
                    <View style={styles.tableBadge}>
                      <Text style={styles.tableBadgeText}>
                        {session.tableNo || 'Walk-in'}
                      </Text>
                    </View>
                    <View>
                      <Text style={styles.orderNo}>Order #{order.orderNo}</Text>
                      <Text style={styles.orderTime}>
                        {formatTime(order.orderTime || order.createdAt)}
                        {session.guestName ? ` · ${session.guestName}` : ''}
                      </Text>
                    </View>
                  </View>

                  <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
                    <Text style={[styles.statusBadgeText, { color: badge.fg }]}>
                      {badge.label}
                    </Text>
                  </View>
                </View>

                {/* Itemized Dishes */}
                <View style={styles.itemsBox}>
                  {order.items.map((item, idx) => {
                    const customList = Object.entries(item.customizations || {})
                      .filter(([, enabled]) => Boolean(enabled))
                      .map(([k]) => k);
                    return (
                      <View key={`${item.itemId}-${idx}`} style={styles.itemRowWrap}>
                        <View style={styles.itemRow}>
                          <Text style={styles.itemQty}>{item.quantity}×</Text>
                          <Text style={styles.itemName} numberOfLines={2}>
                            {item.dishName}
                          </Text>
                          {item.isAddedLater ? (
                            <View style={styles.addedBadge}>
                              <Text style={styles.addedBadgeText}>ADDED</Text>
                            </View>
                          ) : null}
                          <Text style={styles.itemPrice}>₹{item.lineTotal.toFixed(0)}</Text>
                        </View>
                        {customList.length > 0 ? (
                          <Text style={styles.itemSubText}>
                            {customList.join(', ')}
                          </Text>
                        ) : null}
                        {item.notes ? (
                          <Text style={styles.itemSubText}>
                            Note: {item.notes}
                          </Text>
                        ) : null}
                      </View>
                    );
                  })}
                  {order.notes ? (
                    <Text style={styles.orderNote}>Note: {order.notes}</Text>
                  ) : null}
                </View>

                {/* Footer Total & Payment Status */}
                <View style={styles.footerRow}>
                  <View style={styles.totalCol}>
                    <Text style={styles.totalLabel}>Order Total</Text>
                    <Text style={styles.totalAmount}>₹{order.subtotal.toFixed(0)}</Text>
                  </View>
                  <View
                    style={[
                      styles.payChip,
                      {
                        backgroundColor:
                          session.paymentStatus === 'paid'
                            ? colors.successContainer
                            : colors.surfaceContainerHigh,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.payChipText,
                        {
                          color:
                            session.paymentStatus === 'paid'
                              ? colors.onSuccessContainer
                              : colors.onSurfaceVariant,
                        },
                      ]}
                    >
                      {session.paymentStatus.toUpperCase()}
                    </Text>
                  </View>
                </View>

                {/* Waiter Action Buttons */}
                <View style={styles.actionsRow}>
                  {(order.status === 'ordered' || order.status === 'items_added') && (
                    <Pressable
                      disabled={isBusy}
                      onPress={() =>
                        void handleUpdateStatus(session.sessionId, order.orderId, 'preparing')
                      }
                      style={[styles.actionBtn, styles.actionBtnWarn]}
                    >
                      {isBusy ? (
                        <ActivityIndicator size="small" color={colors.onWarning} />
                      ) : (
                        <Text style={styles.actionBtnTextLight}>Mark Preparing</Text>
                      )}
                    </Pressable>
                  )}

                  {order.status === 'preparing' && (
                    <Pressable
                      disabled={isBusy}
                      onPress={() =>
                        void handleUpdateStatus(session.sessionId, order.orderId, 'ready')
                      }
                      style={[styles.actionBtn, styles.actionBtnSuccess]}
                    >
                      {isBusy ? (
                        <ActivityIndicator size="small" color={colors.onSuccess} />
                      ) : (
                        <Text style={styles.actionBtnTextLight}>Mark Ready</Text>
                      )}
                    </Pressable>
                  )}

                  {order.status === 'ready' && (
                    <Pressable
                      disabled={isBusy}
                      onPress={() =>
                        void handleUpdateStatus(session.sessionId, order.orderId, 'served')
                      }
                      style={[styles.actionBtn, styles.actionBtnPrimary]}
                    >
                      {isBusy ? (
                        <ActivityIndicator size="small" color={colors.onPrimary} />
                      ) : (
                        <>
                          <MaterialIcons name="check" size={16} color={colors.onPrimary} />
                          <Text style={styles.actionBtnTextLight}>Mark Served</Text>
                        </>
                      )}
                    </Pressable>
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>
      )}

      {/* Order Details Modal */}
      <Modal
        visible={!!detailTarget}
        transparent
        animationType="fade"
        onRequestClose={() => setDetailTarget(null)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={styles.dismissLayer}
            onPress={() => setDetailTarget(null)}
          />
          {detailTarget && (
            <View style={styles.modalCard}>
              <View style={styles.detailHeader}>
                <View>
                  <Text style={styles.modalTitle}>
                    Order #{detailTarget.order.orderNo}
                  </Text>
                  <Text style={styles.modalSub}>
                    Table {detailTarget.session.tableNo || 'Walk-in'} ·{' '}
                    {formatTime(detailTarget.order.orderTime || detailTarget.order.createdAt)}
                  </Text>
                </View>
                <Pressable
                  onPress={() => setDetailTarget(null)}
                  style={styles.closeBtn}
                >
                  <MaterialIcons name="close" size={20} color={colors.onSurface} />
                </Pressable>
              </View>

              <View style={styles.detailMetaRow}>
                <Text style={styles.detailMetaLabel}>Status</Text>
                <Text style={styles.detailMetaVal}>
                  {getStatusBadge(detailTarget.order.status).label}
                </Text>
              </View>

              <View style={styles.detailMetaRow}>
                <Text style={styles.detailMetaLabel}>Payment</Text>
                <Text style={styles.detailMetaVal}>
                  {detailTarget.session.paymentStatus.toUpperCase()}
                </Text>
              </View>

              {detailTarget.session.guestName ? (
                <View style={styles.detailMetaRow}>
                  <Text style={styles.detailMetaLabel}>Guest</Text>
                  <Text style={styles.detailMetaVal}>
                    {detailTarget.session.guestName}
                  </Text>
                </View>
              ) : null}

              <ScrollView style={styles.detailScroll}>
                <View style={styles.itemsBox}>
                  {detailTarget.order.items.map((item, idx) => (
                    <View key={`${item.itemId}-${idx}`} style={styles.itemRowWrap}>
                      <View style={styles.itemRow}>
                        <Text style={styles.itemQty}>{item.quantity}×</Text>
                        <Text style={styles.itemName}>{item.dishName}</Text>
                        {item.isAddedLater ? (
                          <View style={styles.addedBadge}>
                            <Text style={styles.addedBadgeText}>ADDED</Text>
                          </View>
                        ) : null}
                        <Text style={styles.itemPrice}>₹{item.lineTotal.toFixed(0)}</Text>
                      </View>
                      {item.notes ? (
                        <Text style={styles.itemSubText}>Note: {item.notes}</Text>
                      ) : null}
                    </View>
                  ))}
                </View>
                {detailTarget.order.notes ? (
                  <Text style={[styles.orderNote, { marginTop: 10 }]}>
                    Order note: {detailTarget.order.notes}
                  </Text>
                ) : null}
              </ScrollView>

              <View style={styles.detailFooter}>
                <Text style={styles.detailTotalLabel}>Order Total</Text>
                <Text style={styles.detailTotalVal}>
                  ₹{detailTarget.order.subtotal.toFixed(0)}
                </Text>
              </View>
            </View>
          )}
        </View>
      </Modal>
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
  filterRow: {
    gap: 8,
    paddingVertical: 2,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  filterPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
    color: colors.onSurface,
  },
  filterTextActive: {
    color: colors.onPrimary,
  },
  list: {
    gap: 12,
  },
  cardPressed: {
    opacity: 0.92,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(31, 27, 23, 0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  dismissLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  modalCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.lg,
    padding: 20,
    gap: 12,
    ...shadows.overlay,
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontFamily: fonts.headline,
    fontSize: 20,
    color: colors.onSurface,
  },
  modalSub: {
    fontFamily: fonts.mono,
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  detailMetaLabel: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.onSurfaceVariant,
  },
  detailMetaVal: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    color: colors.onSurface,
  },
  detailScroll: {
    maxHeight: 240,
  },
  detailFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
    paddingTop: 10,
  },
  detailTotalLabel: {
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    color: colors.onSurfaceVariant,
  },
  detailTotalVal: {
    fontFamily: fonts.headline,
    fontSize: 20,
    color: colors.primary,
  },
  orderCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 14,
    gap: 12,
    ...shadows.card,
  },
  orderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  orderHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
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
  orderNo: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.onSurface,
  },
  orderTime: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.full,
  },
  statusBadgeText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 12,
    textTransform: 'capitalize',
  },
  itemsBox: {
    backgroundColor: colors.surfaceContainerLow,
    borderRadius: radii.default,
    padding: 10,
    gap: 6,
  },
  itemRowWrap: {
    gap: 2,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  addedBadge: {
    backgroundColor: colors.secondaryContainer,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radii.sm,
  },
  addedBadgeText: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    color: colors.onSecondaryContainer,
  },
  itemSubText: {
    fontFamily: fonts.body,
    fontSize: 11,
    color: colors.onSurfaceVariant,
    marginLeft: 34,
  },
  itemQty: {
    fontFamily: fonts.monoMedium,
    fontSize: 13,
    color: colors.primary,
    width: 26,
  },
  itemName: {
    flex: 1,
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
    color: colors.onSurface,
  },
  itemPrice: {
    fontFamily: fonts.mono,
    fontSize: 13,
    color: colors.onSurface,
  },
  orderNote: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.secondary,
    marginTop: 4,
    fontStyle: 'italic',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  totalCol: {
    gap: 1,
  },
  totalLabel: {
    fontFamily: fonts.body,
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
  totalAmount: {
    fontFamily: fonts.monoMedium,
    fontSize: 16,
    color: colors.onSurface,
  },
  payChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.sm,
  },
  payChipText: {
    fontFamily: fonts.monoMedium,
    fontSize: 11,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: radii.default,
    paddingVertical: 11,
  },
  actionBtnWarn: {
    backgroundColor: colors.warning,
  },
  actionBtnSuccess: {
    backgroundColor: colors.success,
  },
  actionBtnPrimary: {
    backgroundColor: colors.primary,
  },
  actionBtnTextLight: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    color: colors.onPrimary,
  },
  emptyCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 28,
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
});
