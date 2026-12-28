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

import { apiRegistry, getApiErrorMessage } from '../../api';
import { SessionListSkeleton, SkeletonBox } from '../../components/SkeletonLoader';
import { useRealtime } from '../../context/RealtimeContext';
import { normalizeTableCode } from '../../lib/guestSessionStorage';
import { colors, fonts, radii, shadows, spacing } from '../../theme/tokens';

interface ReceptionistDashboardScreenProps {
  hotelId?: string;
  hotelSlug?: string;
  hotelName: string;
  totalTables: number;
  totalRooms: number;
  onNavigate: (route: string) => void;
}

export function ReceptionistDashboardScreen({
  hotelId,
  hotelSlug,
  hotelName,
  totalTables,
  totalRooms,
  onNavigate,
}: ReceptionistDashboardScreenProps) {
  const { guestSessions, guestSessionsLoading, wsStatus, refreshGuestSessions } = useRealtime();
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyCallId, setBusyCallId] = useState<string | null>(null);

  // Check-in modal state
  const [checkinOpen, setCheckinOpen] = useState(false);
  const [tableNo, setTableNo] = useState('');
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [creating, setCreating] = useState(false);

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
        setError(getApiErrorMessage(err, 'Failed to load front desk data.'));
      } finally {
        if (isRefresh) setRefreshing(false);
      }
    },
    [refreshGuestSessions, hotelId, hotelSlug]
  );

  useEffect(() => {
    void fetchSessions(false);
  }, [fetchSessions]);

  const metrics = useMemo(() => {
    const active = guestSessions.filter((s) => s.sessionStatus === 'active');
    const uniqueTables = new Set(
      active.map((s) => (s.tableNo || '').trim().toUpperCase()).filter(Boolean)
    );
    const occupiedTables = uniqueTables.size;
    const availableTables = Math.max(totalTables - occupiedTables, 0);
    return {
      activeGuests: active.length,
      occupiedTables,
      availableTables,
      activeList: active.slice(0, 6),
    };
  }, [guestSessions, totalTables]);

  const handleCheckIn = async () => {
    const trimmedTarget = tableNo.trim();
    if (!trimmedTarget) {
      Alert.alert('Table / Room required', 'Enter a table or room number (e.g. T-05 or R-101).');
      return;
    }
    const normTarget = normalizeTableCode(trimmedTarget);
    if (normTarget) {
      const conflict = guestSessions.find((s) => {
        if (s.sessionStatus !== 'active') return false;
        if (hotelId && s.hotelId && s.hotelId !== hotelId) return false;
        return normalizeTableCode(s.tableNo) === normTarget;
      });
      if (conflict) {
        Alert.alert(
          'Already occupied',
          `${trimmedTarget} already has an active session on another device. Close that session first.`
        );
        return;
      }
    }
    setCreating(true);
    try {
      await apiRegistry.guestSessions.create({
        hotelId: hotelId || undefined,
        hotelSlug: hotelSlug || undefined,
        tableNo: tableNo.trim(),
        guestName: guestName.trim() || undefined,
        guestPhone: guestPhone.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      setCheckinOpen(false);
      setTableNo('');
      setGuestName('');
      setGuestPhone('');
      setNotes('');
      await fetchSessions(false);
      Alert.alert('Checked in', 'Guest session created successfully.');
    } catch (err) {
      Alert.alert('Check-in failed', getApiErrorMessage(err, 'Could not create guest session.'));
    } finally {
      setCreating(false);
    }
  };

  const handleCallWaiter = async (sessionId: string) => {
    setBusyCallId(sessionId);
    try {
      await apiRegistry.guestSessions.callWaiter(sessionId, {
        reason: 'Front desk assistance request',
      });
      Alert.alert('Waiter notified', 'Alert sent to floor staff.');
    } catch (err) {
      Alert.alert('Request failed', getApiErrorMessage(err, 'Could not notify waiter.'));
    } finally {
      setBusyCallId(null);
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
        {/* Front Desk Banner */}
        <View style={styles.heroCard}>
          <View style={styles.heroRow}>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={styles.heroEyebrow}>
                FRONT DESK · {wsStatus === 'connected' ? 'LIVE' : wsStatus.toUpperCase()}
              </Text>
              <Text style={styles.heroTitle}>{hotelName || 'Reception Desk'}</Text>
              <Text style={styles.heroSub}>
                Check in guests, track occupancy, and coordinate with floor staff.
              </Text>
            </View>
            <View style={styles.heroIconWrap}>
              <MaterialIcons name="room-service" size={26} color={colors.info} />
            </View>
          </View>

          <Pressable
            onPress={() => setCheckinOpen(true)}
            style={({ pressed }) => [styles.checkinBtn, pressed && styles.pressed]}
          >
            <MaterialIcons name="person-add" size={18} color={colors.onPrimary} />
            <Text style={styles.checkinBtnText}>Check-in Guest</Text>
          </Pressable>
        </View>

        {error ? (
          <Pressable onPress={() => void fetchSessions(false)} style={styles.errorBanner}>
            <MaterialIcons name="error-outline" size={18} color={colors.error} />
            <Text style={styles.errorText}>{error}</Text>
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        ) : null}

        {/* 4 KPI Cards */}
        {showSkeleton ? (
          <View style={styles.kpiGrid}>
            {[0, 1, 2, 3].map((k) => (
              <View key={k} style={styles.kpiCard}>
                <SkeletonBox width="50%" height={12} />
                <SkeletonBox width="45%" height={26} style={{ marginTop: 10 }} />
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.kpiGrid}>
            <Pressable
              style={({ pressed }) => [styles.kpiCard, pressed && styles.pressed]}
              onPress={() => onNavigate('receptionist_sessions')}
            >
              <Text style={styles.kpiLabel}>Active Guests</Text>
              <Text style={styles.kpiValue}>{metrics.activeGuests}</Text>
              <Text style={styles.kpiSub}>Live sessions</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [styles.kpiCard, pressed && styles.pressed]}
              onPress={() => onNavigate('receptionist_sessions')}
            >
              <Text style={styles.kpiLabel}>Occupied Tables</Text>
              <Text style={styles.kpiValue}>{metrics.occupiedTables}</Text>
              <Text style={styles.kpiSub}>Of {totalTables || '—'} total</Text>
            </Pressable>

            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Available Tables</Text>
              <Text style={[styles.kpiValue, { color: colors.success }]}>
                {totalTables > 0 ? metrics.availableTables : '—'}
              </Text>
              <Text style={styles.kpiSub}>Ready to seat</Text>
            </View>

            <Pressable
              style={({ pressed }) => [styles.kpiCard, pressed && styles.pressed]}
              onPress={() => onNavigate('receptionist_billing')}
            >
              <Text style={styles.kpiLabel}>Rooms Capacity</Text>
              <Text style={styles.kpiValue}>{totalRooms}</Text>
              <Text style={styles.kpiSub}>Configured rooms</Text>
            </Pressable>
          </View>
        )}

        {/* Active Guest Preview */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Active Guest Sessions</Text>
          <Pressable onPress={() => onNavigate('receptionist_sessions')}>
            <Text style={styles.sectionLink}>View all</Text>
          </Pressable>
        </View>

        {showSkeleton ? (
          <SessionListSkeleton count={3} />
        ) : metrics.activeList.length === 0 ? (
          <View style={styles.emptyCard}>
            <MaterialIcons name="people-outline" size={30} color={colors.outline} />
            <Text style={styles.emptyTitle}>No active guest sessions</Text>
            <Text style={styles.emptySub}>
              Tap Check-in Guest above to open a new table or room session.
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            {metrics.activeList.map((session) => {
              const isBusy = busyCallId === session.sessionId;
              return (
                <View key={session.sessionId} style={styles.guestCard}>
                  <View style={styles.guestLeft}>
                    <View style={styles.tableBadge}>
                      <Text style={styles.tableBadgeText}>
                        {session.tableNo || 'Walk-in'}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.guestName} numberOfLines={1}>
                        {session.guestName || 'Active Guest'}
                      </Text>
                      <Text style={styles.guestMeta}>
                        {session.orderStatus} · ₹{(Number(session.totalAmount) || 0).toFixed(0)}
                      </Text>
                    </View>
                  </View>

                  <Pressable
                    disabled={isBusy}
                    onPress={() => void handleCallWaiter(session.sessionId)}
                    style={({ pressed }) => [styles.callBtn, (pressed || isBusy) && styles.pressed]}
                  >
                    {isBusy ? (
                      <ActivityIndicator size="small" color={colors.primary} />
                    ) : (
                      <>
                        <MaterialIcons name="notifications-active" size={14} color={colors.primary} />
                        <Text style={styles.callBtnText}>Call</Text>
                      </>
                    )}
                  </Pressable>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Check-in Guest Modal */}
      <Modal
        visible={checkinOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setCheckinOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={styles.dismissLayer} onPress={() => setCheckinOpen(false)} />
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Check-in Guest</Text>
              <Pressable onPress={() => setCheckinOpen(false)}>
                <MaterialIcons name="close" size={22} color={colors.onSurface} />
              </Pressable>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Table / Room No *</Text>
              <TextInput
                value={tableNo}
                onChangeText={setTableNo}
                placeholder="e.g. T-05 or R-101"
                placeholderTextColor={colors.outline}
                style={styles.input}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Guest Name</Text>
              <TextInput
                value={guestName}
                onChangeText={setGuestName}
                placeholder="Full name (optional)"
                placeholderTextColor={colors.outline}
                style={styles.input}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Phone Number</Text>
              <TextInput
                value={guestPhone}
                onChangeText={setGuestPhone}
                placeholder="Mobile number (optional)"
                placeholderTextColor={colors.outline}
                keyboardType="phone-pad"
                style={styles.input}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Notes</Text>
              <TextInput
                value={notes}
                onChangeText={setNotes}
                placeholder="Special requests (optional)"
                placeholderTextColor={colors.outline}
                style={styles.input}
              />
            </View>

            <Pressable
              disabled={creating}
              onPress={() => void handleCheckIn()}
              style={({ pressed }) => [styles.submitBtn, (pressed || creating) && styles.pressed]}
            >
              {creating ? (
                <ActivityIndicator size="small" color={colors.onPrimary} />
              ) : (
                <Text style={styles.submitBtnText}>Create Guest Session</Text>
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
  heroCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 18,
    gap: 14,
    ...shadows.card,
  },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroEyebrow: { fontFamily: fonts.monoMedium, fontSize: 11, color: colors.info, letterSpacing: 0.6 },
  heroTitle: { fontFamily: fonts.headline, fontSize: 22, color: colors.onSurface },
  heroSub: { fontFamily: fonts.body, fontSize: 13, color: colors.onSurfaceVariant },
  heroIconWrap: {
    width: 48,
    height: 48,
    borderRadius: radii.md,
    backgroundColor: colors.infoContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    borderRadius: radii.default,
    paddingVertical: 12,
  },
  checkinBtnText: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.onPrimary },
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
  kpiLabel: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.onSurfaceVariant },
  kpiValue: { fontFamily: fonts.headline, fontSize: 26, color: colors.onSurface, marginTop: 2 },
  kpiSub: { fontFamily: fonts.body, fontSize: 12, color: colors.onSurfaceVariant },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  sectionTitle: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.onSurface },
  sectionLink: { fontFamily: fonts.bodySemiBold, fontSize: 13, color: colors.primary },
  list: { gap: 10 },
  guestCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 12,
    ...shadows.card,
  },
  guestLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  tableBadge: {
    backgroundColor: colors.infoContainer,
    borderRadius: radii.default,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  tableBadgeText: { fontFamily: fonts.monoMedium, fontSize: 12, color: colors.onInfoContainer },
  guestName: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.onSurface },
  guestMeta: { fontFamily: fonts.body, fontSize: 12, color: colors.onSurfaceVariant, textTransform: 'capitalize' },
  callBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surfaceVariant,
    borderRadius: radii.default,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  callBtnText: { fontFamily: fonts.bodySemiBold, fontSize: 12, color: colors.primary },
  emptyCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 24,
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
    gap: 12,
    ...shadows.overlay,
  },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  modalTitle: { fontFamily: fonts.headline, fontSize: 20, color: colors.onSurface },
  field: { gap: 4 },
  label: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.onSurfaceVariant },
  input: {
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radii.default,
    backgroundColor: colors.surfaceContainerLow,
    paddingHorizontal: 12,
    height: 44,
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.onSurface,
  },
  submitBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.default,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 4,
  },
  submitBtnText: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.onPrimary },
  pressed: { opacity: 0.85 },
});
