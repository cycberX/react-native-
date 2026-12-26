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
  apiRegistry,
  getApiErrorMessage,
  type GuestSessionRecord,
} from '../../api';
import { SessionListSkeleton } from '../../components/SkeletonLoader';
import { useRealtime } from '../../context/RealtimeContext';
import { colors, fonts, radii, shadows, spacing } from '../../theme/tokens';

type SessionFilter = 'all' | 'active' | 'closed';

interface ReceptionistSessionsScreenProps {
  hotelId?: string;
  hotelSlug?: string;
}

function formatTime(iso?: string | null): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function ReceptionistSessionsScreen({
  hotelId,
  hotelSlug,
}: ReceptionistSessionsScreenProps) {
  const { guestSessions, guestSessionsLoading, refreshGuestSessions } = useRealtime();
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<SessionFilter>('active');
  const [search, setSearch] = useState('');
  const [detailTarget, setDetailTarget] = useState<GuestSessionRecord | null>(null);
  const [callingId, setCallingId] = useState<string | null>(null);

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
        setError(getApiErrorMessage(err, 'Failed to load guest sessions.'));
      } finally {
        if (isRefresh) setRefreshing(false);
      }
    },
    [refreshGuestSessions, hotelId, hotelSlug]
  );

  useEffect(() => {
    void fetchSessions(false);
  }, [fetchSessions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...guestSessions]
      .sort((a, b) =>
        (b.updatedAt || b.createdAt || '').localeCompare(a.updatedAt || a.createdAt || '')
      )
      .filter((s) => {
        if (filter !== 'all' && s.sessionStatus !== filter) return false;
        if (!q) return true;
        return (
          (s.tableNo || '').toLowerCase().includes(q) ||
          (s.guestName || '').toLowerCase().includes(q) ||
          (s.guestPhone || '').toLowerCase().includes(q)
        );
      });
  }, [guestSessions, filter, search]);

  const handleCallWaiter = async (sessionId: string) => {
    setCallingId(sessionId);
    try {
      await apiRegistry.guestSessions.callWaiter(sessionId, {
        reason: 'Front desk assistance request',
      });
      Alert.alert('Waiter notified', 'Floor staff have been alerted.');
    } catch (err) {
      Alert.alert('Request failed', getApiErrorMessage(err, 'Could not call waiter.'));
    } finally {
      setCallingId(null);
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
            onRefresh={() => void fetchSessions(true)}
            tintColor={colors.info}
            colors={[colors.info]}
          />
        }
      >
        {/* Search */}
        <View style={styles.searchWrap}>
          <MaterialIcons name="search" size={20} color={colors.outline} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search table, guest name, or phone..."
            placeholderTextColor={colors.outline}
            style={styles.searchInput}
          />
          {search.length > 0 ? (
            <Pressable onPress={() => setSearch('')}>
              <MaterialIcons name="close" size={18} color={colors.outline} />
            </Pressable>
          ) : null}
        </View>

        {/* Filter Pills */}
        <View style={styles.filterRow}>
          {(['all', 'active', 'closed'] as SessionFilter[]).map((key) => {
            const active = filter === key;
            return (
              <Pressable
                key={key}
                onPress={() => setFilter(key)}
                style={[styles.pill, active && styles.pillActive]}
              >
                <Text style={[styles.pillText, active && styles.pillTextActive]}>
                  {key.charAt(0).toUpperCase() + key.slice(1)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {error ? (
          <Pressable onPress={() => void fetchSessions(false)} style={styles.errorBanner}>
            <MaterialIcons name="error-outline" size={18} color={colors.error} />
            <Text style={styles.errorText}>{error}</Text>
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        ) : null}

        {showSkeleton ? (
          <SessionListSkeleton count={4} />
        ) : filtered.length === 0 ? (
          <View style={styles.emptyCard}>
            <MaterialIcons name="people-outline" size={32} color={colors.outline} />
            <Text style={styles.emptyTitle}>No guest sessions found</Text>
            <Text style={styles.emptySub}>
              Live guest check-ins and table sessions appear here automatically.
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            {filtered.map((session) => {
              const isActive = session.sessionStatus === 'active';
              return (
                <Pressable
                  key={session.sessionId}
                  onPress={() => setDetailTarget(session)}
                  style={({ pressed }) => [styles.card, pressed && styles.pressed]}
                >
                  <View style={styles.cardTop}>
                    <View style={styles.tableBadge}>
                      <Text style={styles.tableBadgeText}>
                        {session.tableNo || 'Walk-in'}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.guestName}>
                        {session.guestName || 'Active Guest'}
                      </Text>
                      <Text style={styles.guestPhone}>
                        {session.guestPhone || `Checked in ${formatTime(session.loginTime || session.createdAt)}`}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.statusChip,
                        {
                          backgroundColor: isActive
                            ? colors.successContainer
                            : colors.surfaceContainerHigh,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusChipText,
                          {
                            color: isActive
                              ? colors.onSuccessContainer
                              : colors.onSurfaceVariant,
                          },
                        ]}
                      >
                        {isActive ? 'Active' : 'Closed'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.metaRow}>
                    <Text style={styles.metaText}>
                      Order: {session.orderStatus}
                    </Text>
                    <Text style={styles.metaText}>
                      Pay: {session.paymentStatus.toUpperCase()}
                    </Text>
                    <Text style={styles.amountText}>
                      ₹{(Number(session.totalAmount) || 0).toLocaleString()}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Guest Session Details Modal */}
      <Modal
        visible={!!detailTarget}
        transparent
        animationType="fade"
        onRequestClose={() => setDetailTarget(null)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={styles.dismissLayer} onPress={() => setDetailTarget(null)} />
          {detailTarget && (
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <View>
                  <Text style={styles.modalTitle}>
                    {detailTarget.guestName || 'Guest Session'}
                  </Text>
                  <Text style={styles.modalSub}>
                    {detailTarget.tableNo || 'Walk-in'} · Checked in{' '}
                    {formatTime(detailTarget.loginTime || detailTarget.createdAt)}
                  </Text>
                </View>
                <Pressable onPress={() => setDetailTarget(null)} style={styles.closeBtn}>
                  <MaterialIcons name="close" size={20} color={colors.onSurface} />
                </Pressable>
              </View>

              <View style={styles.detailLine}>
                <Text style={styles.detailLabel}>Phone</Text>
                <Text style={styles.detailVal}>{detailTarget.guestPhone || '—'}</Text>
              </View>
              <View style={styles.detailLine}>
                <Text style={styles.detailLabel}>Order Status</Text>
                <Text style={[styles.detailVal, { textTransform: 'capitalize' }]}>
                  {detailTarget.orderStatus}
                </Text>
              </View>
              <View style={styles.detailLine}>
                <Text style={styles.detailLabel}>Payment Status</Text>
                <Text style={styles.detailVal}>
                  {detailTarget.paymentStatus.toUpperCase()}
                </Text>
              </View>
              <View style={styles.detailLine}>
                <Text style={styles.detailLabel}>Total Amount</Text>
                <Text style={styles.detailVal}>
                  ₹{(Number(detailTarget.totalAmount) || 0).toLocaleString()}
                </Text>
              </View>
              {detailTarget.notes ? (
                <Text style={styles.notesText}>Note: {detailTarget.notes}</Text>
              ) : null}

              {detailTarget.sessionStatus === 'active' && (
                <Pressable
                  disabled={callingId === detailTarget.sessionId}
                  onPress={() => void handleCallWaiter(detailTarget.sessionId)}
                  style={({ pressed }) => [styles.callBtn, pressed && styles.pressed]}
                >
                  {callingId === detailTarget.sessionId ? (
                    <ActivityIndicator size="small" color={colors.onPrimary} />
                  ) : (
                    <>
                      <MaterialIcons
                        name="notifications-active"
                        size={18}
                        color={colors.onPrimary}
                      />
                      <Text style={styles.callBtnText}>Call Waiter</Text>
                    </>
                  )}
                </Pressable>
              )}
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  container: { flex: 1 },
  content: { padding: spacing.gutterLg, paddingBottom: 108, gap: spacing.gutterMd },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    paddingHorizontal: 12,
    height: 46,
  },
  searchInput: { flex: 1, fontFamily: fonts.body, fontSize: 14, color: colors.onSurface },
  filterRow: { flexDirection: 'row', gap: 8 },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  pillActive: { backgroundColor: colors.info, borderColor: colors.info },
  pillText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.onSurface },
  pillTextActive: { color: colors.onInfo },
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
  list: { gap: 10 },
  card: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 14,
    gap: 10,
    ...shadows.card,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tableBadge: {
    backgroundColor: colors.infoContainer,
    borderRadius: radii.default,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  tableBadgeText: { fontFamily: fonts.monoMedium, fontSize: 12, color: colors.onInfoContainer },
  guestName: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.onSurface },
  guestPhone: { fontFamily: fonts.body, fontSize: 12, color: colors.onSurfaceVariant },
  statusChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radii.sm },
  statusChipText: { fontFamily: fonts.bodySemiBold, fontSize: 11 },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
    paddingTop: 8,
  },
  metaText: { fontFamily: fonts.body, fontSize: 12, color: colors.onSurfaceVariant, textTransform: 'capitalize' },
  amountText: { fontFamily: fonts.monoMedium, fontSize: 14, color: colors.onSurface },
  emptyCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 28,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.onSurface },
  emptySub: { fontFamily: fonts.body, fontSize: 13, color: colors.onSurfaceVariant, textAlign: 'center' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(31, 27, 23, 0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  dismissLayer: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  modalCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.lg,
    padding: 20,
    gap: 10,
    ...shadows.overlay,
  },
  modalHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 4 },
  modalTitle: { fontFamily: fonts.headline, fontSize: 20, color: colors.onSurface },
  modalSub: { fontFamily: fonts.mono, fontSize: 12, color: colors.onSurfaceVariant },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailLine: { flexDirection: 'row', justifyContent: 'space-between' },
  detailLabel: { fontFamily: fonts.body, fontSize: 13, color: colors.onSurfaceVariant },
  detailVal: { fontFamily: fonts.bodySemiBold, fontSize: 13, color: colors.onSurface },
  notesText: { fontFamily: fonts.body, fontSize: 12, color: colors.secondary, fontStyle: 'italic' },
  callBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    borderRadius: radii.default,
    paddingVertical: 12,
    marginTop: 6,
  },
  callBtnText: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.onPrimary },
  pressed: { opacity: 0.85 },
});
