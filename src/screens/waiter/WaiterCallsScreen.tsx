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

import { getApiErrorMessage, type GuestSessionRecord } from '../../api';
import { SessionListSkeleton } from '../../components/SkeletonLoader';
import { useRealtime } from '../../context/RealtimeContext';
import { colors, fonts, radii, shadows, spacing } from '../../theme/tokens';

const QUICK_REASONS = [
  'Assistance needed',
  'Water / Cutlery',
  'Order inquiry',
  'Ask for Bill',
];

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
    callWaiter,
    acknowledgeWaiterCall,
  } = useRealtime();

  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Create / Send Waiter Call Modal
  const [callModalOpen, setCallModalOpen] = useState(false);
  const [selectedSession, setSelectedSession] = useState<GuestSessionRecord | null>(null);
  const [reason, setReason] = useState(QUICK_REASONS[0]);
  const [note, setNote] = useState('');
  const [sendingCall, setSendingCall] = useState(false);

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

  const { pendingCalls, acknowledgedCalls, activeSessions } = useMemo(() => {
    const active = guestSessions.filter((s) => s.sessionStatus === 'active');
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
    return { pendingCalls: pending, acknowledgedCalls: acknowledged, activeSessions: active };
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

  const openCallModal = (session?: GuestSessionRecord) => {
    setSelectedSession(session ?? activeSessions[0] ?? null);
    setReason(QUICK_REASONS[0]);
    setNote('');
    setCallModalOpen(true);
  };

  const handleSendWaiterCall = async () => {
    if (!selectedSession) {
      Alert.alert('No session selected', 'Select an active guest session first.');
      return;
    }
    setSendingCall(true);
    try {
      await callWaiter(selectedSession.sessionId, {
        reason: reason.trim() || 'Assistance needed',
        note: note.trim() || undefined,
      });
      setCallModalOpen(false);
      setNote('');
    } catch (err) {
      Alert.alert(
        'Call failed',
        getApiErrorMessage(err, 'Could not send waiter call.')
      );
    } finally {
      setSendingCall(false);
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
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <View style={styles.sectionHeaderRow}>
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

          {activeSessions.length > 0 && (
            <Pressable
              onPress={() => openCallModal()}
              style={({ pressed }) => [styles.newCallBtn, pressed && styles.pressed]}
            >
              <MaterialIcons name="add-alert" size={16} color={colors.onPrimary} />
              <Text style={styles.newCallBtnText}>Call Waiter</Text>
            </Pressable>
          )}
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

      {/* Send Waiter Call Modal (uses POST /api/v1/guest-sessions/{sessionId}/call-waiter) */}
      <Modal
        visible={callModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setCallModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={styles.dismissLayer} onPress={() => setCallModalOpen(false)} />
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Call Waiter for Table</Text>
              <Pressable onPress={() => setCallModalOpen(false)}>
                <MaterialIcons name="close" size={22} color={colors.onSurface} />
              </Pressable>
            </View>

            <Text style={styles.modalLabel}>Select Active Guest Session</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.sessionPicker}>
              {activeSessions.map((s) => {
                const active = selectedSession?.sessionId === s.sessionId;
                return (
                  <Pressable
                    key={s.sessionId}
                    onPress={() => setSelectedSession(s)}
                    style={[styles.sessionChip, active && styles.sessionChipActive]}
                  >
                    <Text style={[styles.sessionChipText, active && styles.sessionChipTextActive]}>
                      {s.tableNo || s.sessionId.slice(-5).toUpperCase()}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Text style={styles.modalLabel}>Reason</Text>
            <View style={styles.reasonsWrap}>
              {QUICK_REASONS.map((r) => {
                const active = reason === r;
                return (
                  <Pressable
                    key={r}
                    onPress={() => setReason(r)}
                    style={[styles.reasonChip, active && styles.reasonChipActive]}
                  >
                    <Text style={[styles.reasonChipText, active && styles.reasonChipTextActive]}>
                      {r}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="Optional note (e.g. extra plates, hot water)..."
              placeholderTextColor={colors.outline}
              style={styles.noteInput}
              multiline
            />

            <Pressable
              disabled={sendingCall}
              onPress={() => void handleSendWaiterCall()}
              style={({ pressed }) => [styles.sendBtn, (pressed || sendingCall) && styles.pressed]}
            >
              {sendingCall ? (
                <ActivityIndicator size="small" color={colors.onPrimary} />
              ) : (
                <>
                  <MaterialIcons name="notifications-active" size={18} color={colors.onPrimary} />
                  <Text style={styles.sendBtnText}>Send Call Alert</Text>
                </>
              )}
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  container: { flex: 1 },
  content: { padding: spacing.gutterLg, paddingBottom: 108, gap: spacing.gutterMd },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionTitle: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.onSurface },
  countBadge: {
    minWidth: 24,
    height: 24,
    borderRadius: radii.full,
    paddingHorizontal: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countBadgeText: { fontFamily: fonts.monoMedium, fontSize: 12 },
  newCallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primary,
    borderRadius: radii.default,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  newCallBtnText: { fontFamily: fonts.bodySemiBold, fontSize: 12, color: colors.onPrimary },
  list: { gap: 10 },
  callCardPending: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.md,
    borderWidth: 2,
    borderColor: colors.error,
    padding: 14,
    gap: 12,
    ...shadows.card,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tableBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.error,
    borderRadius: radii.default,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  tableBadgeText: { fontFamily: fonts.monoMedium, fontSize: 13, color: colors.onError },
  callTime: { fontFamily: fonts.mono, fontSize: 12, color: colors.onSurfaceVariant },
  cardBody: { gap: 4 },
  callReason: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.onSurface },
  callNote: { fontFamily: fonts.body, fontSize: 13, color: colors.onSurfaceVariant },
  guestText: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.primary },
  ackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    borderRadius: radii.default,
    paddingVertical: 12,
  },
  ackBtnText: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.onPrimary },
  pressed: { opacity: 0.85 },
  callCardAck: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 12,
  },
  ackRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tableBadgeMuted: {
    backgroundColor: colors.surfaceContainerHigh,
    borderRadius: radii.default,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  tableBadgeMutedText: { fontFamily: fonts.monoMedium, fontSize: 13, color: colors.onSurface },
  ackReason: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.onSurface },
  ackMeta: { fontFamily: fonts.body, fontSize: 12, color: colors.onSurfaceVariant },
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
    gap: 12,
    ...shadows.overlay,
  },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  modalTitle: { fontFamily: fonts.headline, fontSize: 20, color: colors.onSurface },
  modalLabel: { fontFamily: fonts.bodySemiBold, fontSize: 12, color: colors.onSurfaceVariant },
  sessionPicker: { gap: 8 },
  sessionChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLow,
  },
  sessionChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  sessionChipText: { fontFamily: fonts.monoMedium, fontSize: 13, color: colors.onSurface },
  sessionChipTextActive: { color: colors.onPrimary },
  reasonsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  reasonChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLow,
  },
  reasonChipActive: { backgroundColor: colors.errorContainer, borderColor: colors.error },
  reasonChipText: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.onSurface },
  reasonChipTextActive: { color: colors.onErrorContainer },
  noteInput: {
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radii.default,
    backgroundColor: colors.surfaceContainerLow,
    padding: 12,
    minHeight: 60,
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.onSurface,
    textAlignVertical: 'top',
  },
  sendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.error,
    borderRadius: radii.default,
    paddingVertical: 13,
  },
  sendBtnText: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.onError },
});
