import React, { useCallback, useEffect, useState } from 'react';
import {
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
  apiRegistry,
  getApiErrorMessage,
  type ApiAttendanceStatus,
  type ApiStaffMember,
} from '../../api';
import { SkeletonBox } from '../../components/SkeletonLoader';
import { colors, radii, shadows, typography } from '../../theme/tokens';

const OPTIONS: ApiAttendanceStatus[] = ['present', 'half_day', 'absent', 'late', 'leave'];
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function formatStatusLabel(st: ApiAttendanceStatus): string {
  switch (st) {
    case 'half_day':
      return 'Half Day';
    case 'present':
      return 'Present';
    case 'absent':
      return 'Absent';
    case 'late':
      return 'Late';
    case 'leave':
      return 'Leave';
  }
}

interface ManagerAttendanceScreenProps {
  hotelId: string;
}

function formatDateIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getStatusColors(st?: ApiAttendanceStatus) {
  switch (st) {
    case 'present':
      return { bg: colors.successContainer, fg: colors.onSuccessContainer, border: colors.success };
    case 'absent':
      return { bg: colors.errorContainer, fg: colors.onErrorContainer, border: colors.error };
    case 'late':
      return { bg: colors.warningContainer, fg: colors.onWarningContainer, border: colors.warning };
    case 'leave':
      return { bg: colors.infoContainer, fg: colors.onInfoContainer, border: colors.info };
    case 'half_day':
      return { bg: colors.surfaceVariant, fg: colors.primary, border: colors.primary };
    default:
      return { bg: colors.surfaceContainerLow, fg: colors.onSurfaceVariant, border: colors.outlineVariant };
  }
}

export function ManagerAttendanceScreen({ hotelId }: ManagerAttendanceScreenProps) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const todayDay = now.getDate();
  const todayIso = formatDateIso(now);
  const firstDayOfMonth = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthFrom = formatDateIso(firstDayOfMonth);
  const monthTo = formatDateIso(new Date(year, month, daysInMonth));
  const monthLabel = now.toLocaleString('en-US', { month: 'long', year: 'numeric' });
  const firstDayOffset = firstDayOfMonth.getDay();

  const [staff, setStaff] = useState<ApiStaffMember[]>([]);
  const [historyByUser, setHistoryByUser] = useState<Record<string, Record<number, ApiAttendanceStatus>>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detailStaffId, setDetailStaffId] = useState<string | null>(null);

  const loadAttendance = useCallback(
    async (isRefresh = false) => {
      if (!hotelId) {
        setLoading(false);
        return;
      }
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const [staffRes, attRes] = await Promise.all([
          apiRegistry.staff.list({ hotelId }),
          apiRegistry.attendance.list({ hotelId, from: monthFrom, to: monthTo }),
        ]);
        setStaff(staffRes.data ?? []);
        const map: Record<string, Record<number, ApiAttendanceStatus>> = {};
        for (const rec of attRes.data?.items ?? []) {
          const dayNum = Number(rec.date?.split('-')[2]);
          if (!dayNum || !rec.userId) continue;
          if (!map[rec.userId]) map[rec.userId] = {};
          map[rec.userId][dayNum] = rec.status;
        }
        setHistoryByUser(map);
      } catch (err) {
        setError(getApiErrorMessage(err, 'Failed to load attendance.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [hotelId, monthFrom, monthTo]
  );

  useEffect(() => {
    void loadAttendance(false);
  }, [loadAttendance]);

  const handleMark = async (userId: string, status: ApiAttendanceStatus) => {
    const prevStatus = historyByUser[userId]?.[todayDay];
    setHistoryByUser((prev) => ({
      ...prev,
      [userId]: { ...(prev[userId] ?? {}), [todayDay]: status },
    }));
    try {
      await apiRegistry.attendance.mark({
        hotelId,
        userId,
        date: todayIso,
        status,
      });
    } catch (err) {
      setHistoryByUser((prev) => {
        const nextUser = { ...(prev[userId] ?? {}) };
        if (prevStatus) nextUser[todayDay] = prevStatus;
        else delete nextUser[todayDay];
        return { ...prev, [userId]: nextUser };
      });
      Alert.alert('Update failed', getApiErrorMessage(err, 'Could not mark attendance.'));
    }
  };

  const countByStatus = (userId: string, st: ApiAttendanceStatus) =>
    Object.values(historyByUser[userId] ?? {}).filter((v) => v === st).length;

  const presentToday = staff.filter(
    (s) => historyByUser[s.id]?.[todayDay] === 'present'
  ).length;

  const selectedStaff = staff.find((s) => s.id === detailStaffId) || null;
  const calendarCells: Array<number | null> = [
    ...Array(firstDayOffset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadAttendance(true)}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      >
        <View style={styles.summary}>
          <Text style={styles.summaryTitle}>Today · {todayIso}</Text>
          <Text style={styles.summaryMono}>
            {presentToday}/{staff.length} present
          </Text>
        </View>

        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable onPress={() => void loadAttendance(false)} hitSlop={6}>
              <Text style={styles.retryText}>Retry</Text>
            </Pressable>
          </View>
        ) : null}

        {loading && staff.length === 0 ? (
          <View style={styles.listGap}>
            {[1, 2, 3].map((k) => (
              <View key={k} style={styles.card}>
                <SkeletonBox width="52%" height={15} />
                <SkeletonBox width="36%" height={12} />
                <View style={styles.chipRow}>
                  <SkeletonBox height={32} style={{ flex: 1 }} />
                  <SkeletonBox height={32} style={{ flex: 1 }} />
                  <SkeletonBox height={32} style={{ flex: 1 }} />
                  <SkeletonBox height={32} style={{ flex: 1 }} />
                </View>
              </View>
            ))}
          </View>
        ) : staff.length === 0 ? (
          <View style={styles.emptyCard}>
            <MaterialIcons name="fact-check" size={28} color={colors.outline} />
            <Text style={styles.emptyText}>No staff members found for attendance.</Text>
          </View>
        ) : (
          staff.map((m) => {
            const todayStatus = historyByUser[m.id]?.[todayDay];
            const daysPresent = countByStatus(m.id, 'present');
            return (
              <View key={m.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={styles.meta}>
                    <Text style={styles.name}>{m.name}</Text>
                    <Text style={styles.role}>
                      {m.role} · {daysPresent} days present
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => setDetailStaffId(m.id)}
                    style={styles.detailBtn}
                    hitSlop={6}
                  >
                    <MaterialIcons name="calendar-month" size={16} color={colors.primary} />
                    <Text style={styles.detailBtnText}>Details</Text>
                  </Pressable>
                </View>

                <View style={styles.chipRow}>
                  {OPTIONS.map((opt) => {
                    const active = todayStatus === opt;
                    const c = getStatusColors(opt);
                    return (
                      <Pressable
                        key={opt}
                        onPress={() => void handleMark(m.id, opt)}
                        style={[
                          styles.chip,
                          active && { backgroundColor: c.bg, borderColor: c.border },
                        ]}
                      >
                        <Text style={[styles.chipText, active && { color: c.fg }]}>
                          {formatStatusLabel(opt)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      <Modal
        visible={Boolean(selectedStaff)}
        transparent
        animationType="fade"
        onRequestClose={() => setDetailStaffId(null)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setDetailStaffId(null)} />
          {selectedStaff ? (
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <View>
                  <Text style={styles.modalTitle}>{selectedStaff.name}</Text>
                  <Text style={styles.modalSub}>{selectedStaff.role} · {monthLabel}</Text>
                </View>
                <Pressable onPress={() => setDetailStaffId(null)} hitSlop={8}>
                  <MaterialIcons name="close" size={20} color={colors.onSurfaceVariant} />
                </Pressable>
              </View>

              <ScrollView contentContainerStyle={styles.modalBody}>
                <View style={styles.statsRow}>
                  {OPTIONS.map((st) => {
                    const c = getStatusColors(st);
                    const total = countByStatus(selectedStaff.id, st);
                    return (
                      <View key={st} style={[styles.statBox, { backgroundColor: c.bg }]}>
                        <Text style={[styles.statVal, { color: c.fg }]}>{total}</Text>
                        <Text style={[styles.statLabel, { color: c.fg }]}>
                          {formatStatusLabel(st)}
                        </Text>
                      </View>
                    );
                  })}
                </View>

                <View style={styles.weekRow}>
                  {WEEKDAYS.map((w) => (
                    <Text key={w} style={styles.weekDay}>{w}</Text>
                  ))}
                </View>

                <View style={styles.calGrid}>
                  {calendarCells.map((day, idx) => {
                    if (day === null) {
                      return <View key={`empty_${idx}`} style={styles.dayCellWrap} />;
                    }
                    const status = historyByUser[selectedStaff.id]?.[day];
                    const c = getStatusColors(status);
                    return (
                      <View key={day} style={styles.dayCellWrap}>
                        <View
                          style={[
                            styles.dayCell,
                            { backgroundColor: status ? c.bg : colors.surfaceContainerLow },
                          ]}
                        >
                          <Text
                            style={[
                              styles.dayText,
                              { color: status ? c.fg : colors.onSurfaceVariant },
                            ]}
                          >
                            {day}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>

                <View style={styles.legendRow}>
                  {OPTIONS.map((st) => {
                    const c = getStatusColors(st);
                    return (
                      <View key={st} style={styles.legendItem}>
                        <View style={[styles.legendDot, { backgroundColor: c.border }]} />
                        <Text style={styles.legendText}>
                          {formatStatusLabel(st)}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </ScrollView>
            </View>
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  container: { padding: 16, gap: 12, paddingBottom: 108 },
  listGap: { gap: 12 },
  summary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: radii.default,
    backgroundColor: colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 14,
  },
  summaryTitle: { ...typography.titleSm, color: colors.onSurface },
  summaryMono: { ...typography.monoMd, color: colors.primary },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    borderRadius: radii.default,
    backgroundColor: colors.errorContainer,
    padding: 12,
  },
  errorText: { ...typography.bodySm, color: colors.onErrorContainer, flex: 1 },
  retryText: { ...typography.labelMd, color: colors.primary },
  emptyCard: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptyText: { ...typography.bodySm, color: colors.onSurfaceVariant, textAlign: 'center' },
  card: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 14,
    gap: 10,
    ...shadows.card,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  meta: { flex: 1, gap: 2 },
  name: { ...typography.titleSm, color: colors.onSurface },
  role: { ...typography.labelSm, color: colors.onSurfaceVariant, textTransform: 'capitalize' },
  detailBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: radii.default,
    backgroundColor: colors.surfaceVariant,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  detailBtnText: { ...typography.labelSm, color: colors.primary },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    flexGrow: 1,
    minWidth: '18%',
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    alignItems: 'center',
    backgroundColor: colors.surfaceContainerLowest,
  },
  chipText: { ...typography.labelSm, fontSize: 11, color: colors.onSurfaceVariant },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(31, 27, 23, 0.45)', justifyContent: 'center', padding: 14 },
  modalCard: {
    maxHeight: '88%',
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    overflow: 'hidden',
    ...shadows.overlay,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  modalTitle: { ...typography.titleLg, color: colors.onSurface },
  modalSub: { ...typography.labelSm, color: colors.onSurfaceVariant },
  modalBody: { padding: 16, gap: 14 },
  statsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  statBox: { flexGrow: 1, minWidth: '18%', borderRadius: radii.default, paddingVertical: 10, paddingHorizontal: 6, alignItems: 'center', gap: 2 },
  statVal: { ...typography.titleMd, fontVariant: ['tabular-nums'] },
  statLabel: { ...typography.labelSm, fontSize: 10 },
  weekRow: { flexDirection: 'row' },
  weekDay: { width: '14.28%', textAlign: 'center', ...typography.labelSm, color: colors.onSurfaceVariant },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCellWrap: { width: '14.28%', padding: 3 },
  dayCell: { aspectRatio: 1, borderRadius: radii.sm, alignItems: 'center', justifyContent: 'center' },
  dayText: { ...typography.monoSm, fontSize: 11 },
  legendRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingTop: 4 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { ...typography.labelSm, color: colors.onSurfaceVariant },
});
