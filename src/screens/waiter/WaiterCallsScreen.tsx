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
import { SessionListSkeleton } from '../../components/SkeletonLoader';
import { useRealtime } from '../../context/RealtimeContext';
import { colors, fonts, radii, shadows, spacing } from '../../theme/tokens';

function formatTime(iso?: string | null): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function WaiterCallsScreen() {
  const {
    guestSessions,
    guestSessionsLoading,
    refreshGuestSessions,
    acknowledgeWaiterCall,
  } = useRealtime();

  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetchCalls = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      setError(null);
      try {
        await refreshGuestSessions();
      } catch (err) {
        setError(getApiErrorMessage(err, 'Failed to load waiter calls.'));
      } finally {
        if (isRefresh) setRefreshing(false);
      }
    },
    [refreshGuestSessions]
  );

  useEffect(() => {
    void fetchCalls(false);
  }, [fetchCalls]);

  const onRefresh = useCallback(() => void fetchCalls(true), [fetchCalls]);

  const { pendingCalls, acknowledgedCalls } = useMemo(() => {
    const pending = guestSessions
      .filter((s) => s.waiterCall?.status === 'pending')
      .sort((a, b) =>
        (b.waiterCall?.requestedAt || '').localeCompare(a.waiterCall?.requestedAt || '')
      );
    const acknowledged = guestSessions
      .filter((s) => s.waiterCall?.status === 'acknowledged')
      .sort((a, b) =>
        (b.waiterCall?.acknowledgedAt || '').localeCompare(a.waiterCall?.acknowledgedAt || '')
      );
    return { pendingCalls: pending, acknowledgedCalls: acknowledged };
  }, [guestSessions]);

  const handleAcknowledge = async (sessionId: string) => {
    setBusyId(sessionId);
    try {
      await acknowledgeWaiterCall(sessionId);
    } catch (err) {
      Alert.alert(
        'Action failed',
        getApiErrorMessage(err, 'Could not acknowledge waiter call.')
      );
    } finally {
      setBusyId(null);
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
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Pending Calls</Text>
        <View
          style={[
            styles.countBadge,
            {
              backgroundColor:
                pendingCalls.length > 0 ? colors.error : colors.surfaceContainerHighest,
            },
          ]}
        >
          <Text
            style={[
              styles.countBadgeText,
              { color: pendingCalls.length > 0 ? colors.onError : colors.onSurfaceVariant },
            ]}
          >
            {pendingCalls.length}
          </Text>
        </View>
      </View>

      {error ? (
        <Pressable onPress={() => void fetchCalls(false)} style={styles.errorBanner}>
          <MaterialIcons name="error-outline" size={18} color={colors.error} />
          <Text style={styles.errorText}>{error}</Text>
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
      ) : null}

      {showSkeleton ? (
        <SessionListSkeleton count={3} />
      ) : pendingCalls.length === 0 ? (
        <View style={styles.emptyCard}>
          <MaterialIcons name="notifications-none" size={32} color={colors.outline} />
          <Text style={styles.emptyTitle}>No active waiter calls</Text>
          <Text style={styles.emptySub}>
            When a guest taps Call Waiter from their table QR menu, it will appear here with an alert.
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {pendingCalls.map((session) => {
            const call = session.waiterCall;
            const isBusy = busyId === session.sessionId;
            return (
              <View key={session.sessionId} style={styles.callCardPending}>
                <View style={styles.cardTop}>
                  <View style={styles.tableBadge}>
                    <MaterialIcons name="notifications-active" size={16} color={colors.onError} />
                    <Text style={styles.tableBadgeText}>
                      {session.tableNo || 'Table'}
                    </Text>
                  </View>
                  <Text style={styles.callTime}>
                    {formatTime(call?.requestedAt || session.updatedAt)}
                  </Text>
                </View>

                <View style={styles.cardBody}>
                  <Text style={styles.callReason}>
                    {call?.reason || 'Assistance requested'}
                  </Text>
                  {call?.note ? <Text style={styles.callNote}>{call.note}</Text> : null}
                  {session.guestName ? (
                    <Text style={styles.guestText}>Guest: {session.guestName}</Text>
                  ) : null}
                </View>

                <Pressable
                  disabled={isBusy}
                  onPress={() => void handleAcknowledge(session.sessionId)}
                  style={({ pressed }) => [
                    styles.ackBtn,
                    (pressed || isBusy) && styles.pressed,
                  ]}
                >
                  {isBusy ? (
                    <ActivityIndicator size="small" color={colors.onPrimary} />
                  ) : (
                    <>
                      <MaterialIcons name="check-circle" size={18} color={colors.onPrimary} />
                      <Text style={styles.ackBtnText}>Acknowledge</Text>
                    </>
                  )}
                </Pressable>
              </View>
            );
          })}
        </View>
      )}

      {acknowledgedCalls.length > 0 && (
        <>
          <Text style={[styles.sectionTitle, { marginTop: 12 }]}>
            Recently Acknowledged
          </Text>
          <View style={styles.list}>
            {acknowledgedCalls.map((session) => {
              const call = session.waiterCall;
              return (
                <View key={session.sessionId} style={styles.callCardAck}>
                  <View style={styles.ackRow}>
                    <View style={styles.tableBadgeMuted}>
                      <Text style={styles.tableBadgeMutedText}>
                        {session.tableNo || 'Table'}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.ackReason}>
                        {call?.reason || 'Assistance requested'}
                      </Text>
                      <Text style={styles.ackMeta}>
                        Acknowledged {formatTime(call?.acknowledgedAt)}
                      </Text>
                    </View>
                    <MaterialIcons name="check-circle" size={20} color={colors.success} />
                  </View>
                </View>
              );
            })}
          </View>
        </>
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
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 15,
    color: colors.onSurface,
  },
  countBadge: {
    minWidth: 24,
    height: 24,
    borderRadius: radii.full,
    paddingHorizontal: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countBadgeText: {
    fontFamily: fonts.monoMedium,
    fontSize: 12,
  },
  list: {
    gap: 10,
  },
  callCardPending: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.md,
    borderWidth: 2,
    borderColor: colors.error,
    padding: 14,
    gap: 12,
    ...shadows.card,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tableBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.error,
    borderRadius: radii.default,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  tableBadgeText: {
    fontFamily: fonts.monoMedium,
    fontSize: 13,
    color: colors.onError,
  },
  callTime: {
    fontFamily: fonts.mono,
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  cardBody: {
    gap: 4,
  },
  callReason: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 15,
    color: colors.onSurface,
  },
  callNote: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.onSurfaceVariant,
  },
  guestText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    color: colors.primary,
  },
  ackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    borderRadius: radii.default,
    paddingVertical: 12,
  },
  ackBtnText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.onPrimary,
  },
  pressed: {
    opacity: 0.85,
  },
  callCardAck: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 12,
  },
  ackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tableBadgeMuted: {
    backgroundColor: colors.surfaceContainerHigh,
    borderRadius: radii.default,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  tableBadgeMutedText: {
    fontFamily: fonts.monoMedium,
    fontSize: 13,
    color: colors.onSurface,
  },
  ackReason: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.onSurface,
  },
  ackMeta: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.onSurfaceVariant,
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
