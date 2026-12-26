import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import {
  getApiErrorMessage,
  type GuestOrderRecord,
  type GuestSessionRecord,
} from '../../api';
import { SessionListSkeleton } from '../../components/SkeletonLoader';
import { useRealtime } from '../../context/RealtimeContext';
import { colors, fonts, radii, shadows, spacing } from '../../theme/tokens';

type ChefFilter =
  | 'all'
  | 'ordered'
  | 'items_added'
  | 'preparing'
  | 'ready'
  | 'served'
  | 'rejected';

interface TicketRow {
  session: GuestSessionRecord;
  order: GuestOrderRecord;
}

const STATUS_SECTIONS: Array<{
  key: Exclude<ChefFilter, 'all'>;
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

function matchesChefFilter(order: GuestOrderRecord, key: Exclude<ChefFilter, 'all'>): boolean {
  if (key === 'served') return order.status === 'served' || order.status === 'completed';
  if (key === 'rejected') return order.status === 'rejected' || order.status === 'cancelled';
  return order.status === key;
}

function formatTime(iso?: string | null): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

interface ChefOrdersScreenProps {
  hotelId?: string;
  hotelSlug?: string;
}

export function ChefOrdersScreen({ hotelId, hotelSlug }: ChefOrdersScreenProps) {
  const {
    guestSessions,
    guestSessionsLoading,
    refreshGuestSessions,
    updateGuestOrderStatus,
  } = useRealtime();

  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<ChefFilter>('all');
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);

  const [rejectTarget, setRejectTarget] = useState<TicketRow | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [detailTarget, setDetailTarget] = useState<TicketRow | null>(null);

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

  const tickets = useMemo<TicketRow[]>(() => {
    const rows: TicketRow[] = [];
    for (const session of guestSessions) {
      if (session.sessionStatus !== 'active') continue;
      for (const order of session.orders ?? []) {
        rows.push({ session, order });
      }
    }
    return rows.sort((a, b) =>
      (a.order.orderTime || a.order.createdAt || '').localeCompare(
        b.order.orderTime || b.order.createdAt || ''
      )
    );
  }, [guestSessions]);

  const statusCounts = useMemo(() => {
    const counts: Record<ChefFilter, number> = {
      all: tickets.length,
      ordered: 0,
      items_added: 0,
      preparing: 0,
      ready: 0,
      served: 0,
      rejected: 0,
    };
    for (const { order } of tickets) {
      for (const sec of STATUS_SECTIONS) {
        if (matchesChefFilter(order, sec.key)) {
          counts[sec.key] += 1;
        }
      }
    }
    return counts;
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    if (filter === 'all') return tickets;
    return tickets.filter(({ order }) => matchesChefFilter(order, filter));
  }, [tickets, filter]);

  const handleStartPreparing = async (row: TicketRow) => {
    setBusyOrderId(row.order.orderId);
    try {
      await updateGuestOrderStatus(row.session.sessionId, row.order.orderId, {
        status: 'preparing',
      });
    } catch (err) {
      Alert.alert(
        'Update failed',
        getApiErrorMessage(err, 'Could not start preparing this order.')
      );
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectTarget) return;
    setBusyOrderId(rejectTarget.order.orderId);
    try {
      await updateGuestOrderStatus(
        rejectTarget.session.sessionId,
        rejectTarget.order.orderId,
        {
          status: 'rejected',
          rejectionReason: rejectionReason.trim() || undefined,
        }
      );
      setRejectTarget(null);
      setRejectionReason('');
    } catch (err) {
      Alert.alert(
        'Reject failed',
        getApiErrorMessage(err, 'Could not reject this order.')
      );
    } finally {
      setBusyOrderId(null);
    }
  };

  const showSkeleton = guestSessionsLoading && guestSessions.length === 0;

  return (
    <View style={styles.screen}>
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

        {error ? (
          <Pressable onPress={() => void fetchOrders(false)} style={styles.errorBanner}>
            <MaterialIcons name="error-outline" size={18} color={colors.error} />
            <Text style={styles.errorText}>{error}</Text>
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        ) : null}

        {showSkeleton ? (
          <SessionListSkeleton count={4} />
        ) : filteredTickets.length === 0 ? (
          <View style={styles.emptyCard}>
            <MaterialIcons name="local-dining" size={32} color={colors.outline} />
            <Text style={styles.emptyTitle}>No tickets in this status</Text>
            <Text style={styles.emptySub}>
              Incoming orders and added items update here automatically over WebSocket.
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            {filteredTickets.map((row) => {
              const { session, order } = row;
              const isActionable =
                order.status === 'ordered' || order.status === 'items_added';
              const isBusy = busyOrderId === order.orderId;
              const badgeColor =
                order.status === 'preparing'
                  ? { bg: colors.warningContainer, fg: colors.onWarningContainer, label: 'Preparing' }
                  : order.status === 'ready'
                  ? { bg: colors.successContainer, fg: colors.onSuccessContainer, label: 'Ready' }
                  : order.status === 'served' || order.status === 'completed'
                  ? { bg: colors.surfaceVariant, fg: colors.primary, label: 'Served' }
                  : order.status === 'rejected' || order.status === 'cancelled'
                  ? { bg: colors.errorContainer, fg: colors.onErrorContainer, label: order.status }
                  : order.status === 'items_added'
                  ? { bg: colors.secondaryContainer, fg: colors.onSecondaryContainer, label: 'Items Added' }
                  : { bg: colors.infoContainer, fg: colors.onInfoContainer, label: 'Ordered' };

              return (
                <Pressable
                  key={order.orderId}
                  onPress={() => setDetailTarget(row)}
                  style={({ pressed }) => [styles.ticketCard, pressed && styles.cardPressed]}
                >
                  <View style={styles.ticketHeader}>
                    <View style={styles.ticketLeft}>
                      <View style={styles.tableBadge}>
                        <Text style={styles.tableBadgeText}>
                          {session.tableNo || 'Walk-in'}
                        </Text>
                      </View>
                      <View>
                        <Text style={styles.orderNo}>KOT #{order.orderNo}</Text>
                        <Text style={styles.orderTime}>
                          {formatTime(order.orderTime || order.createdAt)}
                        </Text>
                      </View>
                    </View>

                    <View style={[styles.statusBadge, { backgroundColor: badgeColor.bg }]}>
                      <Text style={[styles.statusBadgeText, { color: badgeColor.fg }]}>
                        {badgeColor.label}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.itemsBox}>
                    {order.items.map((item, idx) => {
                      const customList = Object.entries(item.customizations || {})
                        .filter(([, enabled]) => Boolean(enabled))
                        .map(([k]) => k);
                      return (
                        <View key={`${item.itemId}-${idx}`} style={styles.itemRowWrap}>
                          <View style={styles.itemRow}>
                            <Text style={styles.itemQty}>{item.quantity}×</Text>
                            <Text style={styles.itemName}>{item.dishName}</Text>
                            {item.isAddedLater ? (
                              <View style={styles.addedBadge}>
                                <Text style={styles.addedBadgeText}>ADDED</Text>
                              </View>
                            ) : null}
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
                      <Text style={styles.noteText}>Order note: {order.notes}</Text>
                    ) : null}
                    {order.rejectionReason ? (
                      <Text style={styles.rejectText}>
                        Rejected: {order.rejectionReason}
                      </Text>
                    ) : null}
                  </View>

                  {/* Backend Chef RBAC: ordered / items_added -> preparing or rejected */}
                  {isActionable ? (
                    <View style={styles.actionsRow}>
                      <Pressable
                        disabled={isBusy}
                        onPress={() => {
                          setRejectTarget(row);
                          setRejectionReason('');
                        }}
                        style={({ pressed }) => [
                          styles.rejectBtn,
                          (pressed || isBusy) && styles.pressed,
                        ]}
                      >
                        <MaterialIcons name="close" size={18} color={colors.error} />
                        <Text style={styles.rejectBtnText}>Reject</Text>
                      </Pressable>

                      <Pressable
                        disabled={isBusy}
                        onPress={() => void handleStartPreparing(row)}
                        style={({ pressed }) => [
                          styles.prepBtn,
                          (pressed || isBusy) && styles.pressed,
                        ]}
                      >
                        {isBusy ? (
                          <ActivityIndicator size="small" color={colors.onPrimary} />
                        ) : (
                          <>
                            <MaterialIcons
                              name="local-fire-department"
                              size={18}
                              color={colors.onPrimary}
                            />
                            <Text style={styles.prepBtnText}>Start Preparing</Text>
                          </>
                        )}
                      </Pressable>
                    </View>
                  ) : (
                    <View style={styles.tapHintRow}>
                      <Text style={styles.tapHintText}>Tap for details</Text>
                      <MaterialIcons name="chevron-right" size={18} color={colors.outline} />
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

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
                    KOT #{detailTarget.order.orderNo}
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
                  {detailTarget.order.status === 'items_added'
                    ? 'Items Added'
                    : detailTarget.order.status.charAt(0).toUpperCase() +
                      detailTarget.order.status.slice(1)}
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
                        <Text style={styles.detailPrice}>
                          ₹{item.lineTotal.toFixed(0)}
                        </Text>
                      </View>
                      {item.notes ? (
                        <Text style={styles.itemSubText}>Note: {item.notes}</Text>
                      ) : null}
                    </View>
                  ))}
                </View>
                {detailTarget.order.notes ? (
                  <Text style={[styles.noteText, { marginTop: 10 }]}>
                    Order note: {detailTarget.order.notes}
                  </Text>
                ) : null}
                {detailTarget.order.rejectionReason ? (
                  <Text style={[styles.rejectText, { marginTop: 8 }]}>
                    Rejected: {detailTarget.order.rejectionReason}
                  </Text>
                ) : null}
              </ScrollView>

              <View style={styles.detailFooter}>
                <Text style={styles.detailTotalLabel}>Subtotal</Text>
                <Text style={styles.detailTotalVal}>
                  ₹{detailTarget.order.subtotal.toFixed(0)}
                </Text>
              </View>
            </View>
          )}
        </View>
      </Modal>

      {/* Reject Reason Modal */}
      <Modal
        visible={!!rejectTarget}
        transparent
        animationType="fade"
        onRequestClose={() => setRejectTarget(null)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={styles.dismissLayer}
            onPress={() => setRejectTarget(null)}
          />
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Reject Order</Text>
            <Text style={styles.modalSub}>
              {rejectTarget
                ? `KOT #${rejectTarget.order.orderNo} · Table ${rejectTarget.session.tableNo || 'Walk-in'}`
                : ''}
            </Text>
            <TextInput
              value={rejectionReason}
              onChangeText={setRejectionReason}
              placeholder="Reason (e.g. Out of stock ingredient)"
              placeholderTextColor={colors.outline}
              style={styles.reasonInput}
              multiline
            />
            <View style={styles.modalActions}>
              <Pressable
                style={styles.modalCancelBtn}
                onPress={() => setRejectTarget(null)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                disabled={!!busyOrderId}
                style={styles.modalRejectBtn}
                onPress={() => void handleConfirmReject()}
              >
                {busyOrderId ? (
                  <ActivityIndicator size="small" color={colors.onError} />
                ) : (
                  <Text style={styles.modalRejectText}>Confirm Reject</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  container: {
    flex: 1,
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
    backgroundColor: colors.tertiary,
    borderColor: colors.tertiary,
  },
  filterText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
    color: colors.onSurface,
  },
  filterTextActive: {
    color: colors.onTertiary,
  },
  list: {
    gap: 12,
  },
  cardPressed: {
    opacity: 0.92,
  },
  tapHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 2,
  },
  tapHintText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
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
  detailPrice: {
    fontFamily: fonts.mono,
    fontSize: 13,
    color: colors.onSurface,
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
  ticketCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 14,
    gap: 12,
    ...shadows.card,
  },
  ticketHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  ticketLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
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
  orderNo: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 15,
    color: colors.onSurface,
  },
  orderTime: {
    fontFamily: fonts.mono,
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
    padding: 12,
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
    fontSize: 12,
    color: colors.onSurfaceVariant,
    marginLeft: 36,
  },
  itemQty: {
    fontFamily: fonts.monoMedium,
    fontSize: 14,
    color: colors.tertiary,
    width: 28,
  },
  itemName: {
    flex: 1,
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.onSurface,
  },
  noteText: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.secondary,
    marginTop: 4,
    fontStyle: 'italic',
  },
  rejectText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    color: colors.error,
    marginTop: 4,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  rejectBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.errorContainer,
    borderRadius: radii.default,
    paddingVertical: 12,
  },
  rejectBtnText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.error,
  },
  prepBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    borderRadius: radii.default,
    paddingVertical: 12,
  },
  prepBtnText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.onPrimary,
  },
  pressed: {
    opacity: 0.85,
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
  reasonInput: {
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radii.default,
    backgroundColor: colors.surfaceContainerLow,
    padding: 12,
    minHeight: 72,
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.onSurface,
    textAlignVertical: 'top',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  modalCancelBtn: {
    flex: 1,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalCancelText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.onSurface,
  },
  modalRejectBtn: {
    flex: 1,
    borderRadius: radii.default,
    backgroundColor: colors.error,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalRejectText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.onError,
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
