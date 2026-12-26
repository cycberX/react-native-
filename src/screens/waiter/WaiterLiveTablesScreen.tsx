import React, { useCallback, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import type { GuestSessionRecord } from '../../api';
import { SkeletonBox } from '../../components/SkeletonLoader';
import { useAppData } from '../../context/AppDataContext';
import { useRealtime } from '../../context/RealtimeContext';
import { normalizeTableCode } from '../../lib/guestSessionStorage';
import {
  getAllTableStatuses,
  getTableStatusMeta,
  type TableOrderStatus,
} from '../../lib/tableStatus';
import { colors, fonts, radii, shadows, spacing } from '../../theme/tokens';

interface WaiterLiveTablesScreenProps {
  hotelId: string;
  totalTables: number;
  onTakeOrder: (tableCode: string) => void;
}

interface StatusStyle {
  bg: string;
  border: string;
  text: string;
  dot: string;
}

const STATUS_STYLES: Record<TableOrderStatus, StatusStyle> = {
  available: {
    bg: '#E8F7EC',
    border: '#72C98A',
    text: '#004A1F',
    dot: colors.success,
  },
  occupied: {
    bg: colors.surfaceContainerHighest,
    border: colors.outline,
    text: colors.onSurface,
    dot: colors.onSurfaceVariant,
  },
  ordered: {
    bg: colors.infoContainer,
    border: '#7597F5',
    text: colors.onInfoContainer,
    dot: colors.info,
  },
  preparing: {
    bg: colors.warningContainer,
    border: '#E59B69',
    text: colors.onWarningContainer,
    dot: colors.warning,
  },
  dining: {
    bg: '#DCECE5',
    border: '#4D8E75',
    text: colors.primary,
    dot: colors.primary,
  },
  bill_requested: {
    bg: colors.errorContainer,
    border: '#E27A74',
    text: colors.onErrorContainer,
    dot: colors.error,
  },
};

function formatTableCode(num: number): string {
  return `T-${String(num).padStart(2, '0')}`;
}

export function WaiterLiveTablesScreen({
  hotelId,
  totalTables,
  onTakeOrder,
}: WaiterLiveTablesScreenProps) {
  const { tableStatuses, updateTableStatus } = useAppData();
  const {
    guestSessions,
    guestSessionsLoading,
    liveTableStatusMap,
    refreshGuestSessions,
  } = useRealtime();

  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState<TableOrderStatus | 'all'>('all');
  const [selectedTable, setSelectedTable] = useState<string | null>(null);

  const allStatusMetas = useMemo(() => getAllTableStatuses(), []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshGuestSessions();
    } finally {
      setRefreshing(false);
    }
  }, [refreshGuestSessions]);

  const activeSessionByTable = useMemo(() => {
    const map: Record<string, GuestSessionRecord> = {};
    for (const session of guestSessions) {
      if (session.sessionStatus !== 'active') continue;
      const norm = normalizeTableCode(session.tableNo);
      if (norm) {
        map[norm] = session;
      }
    }
    return map;
  }, [guestSessions]);

  const tableCodes = useMemo(() => {
    const count = Math.max(totalTables, 0);
    const list: string[] = [];
    for (let i = 1; i <= count; i += 1) {
      list.push(formatTableCode(i));
    }
    // Include any extra active table sessions not in 1..totalTables
    for (const norm of Object.keys(activeSessionByTable)) {
      const formatted = norm.startsWith('T-') ? norm : `T-${norm}`;
      if (!list.includes(formatted) && !list.includes(norm)) {
        list.push(formatted);
      }
    }
    return list;
  }, [totalTables, activeSessionByTable]);

  const resolveStatus = useCallback(
    (tableCode: string): TableOrderStatus => {
      const norm = normalizeTableCode(tableCode) ?? tableCode;
      // Live WebSocket / backend session state MUST take priority so stale local
      // overrides never freeze a table on an outdated status like "ordered".
      const liveStatus =
        (hotelId ? liveTableStatusMap[`${hotelId}:${norm}`] : undefined) ||
        liveTableStatusMap[norm];
      if (liveStatus) return liveStatus;
      const localKey = hotelId ? `${hotelId}:${norm}` : norm;
      const localOverride = tableStatuses[localKey] || tableStatuses[norm];
      return localOverride ?? 'available';
    },
    [hotelId, tableStatuses, liveTableStatusMap]
  );

  const tables = useMemo(() => {
    return tableCodes.map((code) => {
      const norm = normalizeTableCode(code) ?? code;
      const status = resolveStatus(code);
      const session = activeSessionByTable[norm] ?? null;
      return {
        code,
        norm,
        status,
        session,
        hasWaiterCall: session?.waiterCall?.status === 'pending',
      };
    });
  }, [tableCodes, resolveStatus, activeSessionByTable]);

  const counts = useMemo(() => {
    const result: Record<TableOrderStatus, number> = {
      available: 0,
      occupied: 0,
      ordered: 0,
      preparing: 0,
      dining: 0,
      bill_requested: 0,
    };
    for (const t of tables) {
      result[t.status] += 1;
    }
    return result;
  }, [tables]);

  const filteredTables = useMemo(() => {
    if (activeFilter === 'all') return tables;
    return tables.filter((t) => t.status === activeFilter);
  }, [tables, activeFilter]);

  const selectedTableObj = useMemo(
    () => (selectedTable ? tables.find((t) => t.code === selectedTable) ?? null : null),
    [selectedTable, tables]
  );

  const handleStatusChange = (tableCode: string, nextStatus: TableOrderStatus) => {
    const norm = normalizeTableCode(tableCode) ?? tableCode;
    const localKey = hotelId ? `${hotelId}:${norm}` : norm;
    updateTableStatus(localKey, nextStatus);
  };

  const showSkeleton = guestSessionsLoading && guestSessions.length === 0 && totalTables === 0;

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
        {/* Status Legend & Counts at TOP */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <Text style={styles.summaryTitle}>Live Table Status</Text>
            <Pressable
              onPress={() => setActiveFilter('all')}
              style={[
                styles.allChip,
                activeFilter === 'all' && styles.allChipActive,
              ]}
            >
              <Text
                style={[
                  styles.allChipText,
                  activeFilter === 'all' && styles.allChipTextActive,
                ]}
              >
                All ({tables.length})
              </Text>
            </Pressable>
          </View>

          <View style={styles.legendGrid}>
            {allStatusMetas.map((meta) => {
              const palette = STATUS_STYLES[meta.id];
              const isActive = activeFilter === meta.id;
              return (
                <Pressable
                  key={meta.id}
                  onPress={() =>
                    setActiveFilter((prev) => (prev === meta.id ? 'all' : meta.id))
                  }
                  style={[
                    styles.legendChip,
                    {
                      backgroundColor: palette.bg,
                      borderColor: isActive ? palette.dot : palette.border,
                      borderWidth: isActive ? 2 : 1,
                    },
                  ]}
                >
                  <View style={[styles.dot, { backgroundColor: palette.dot }]} />
                  <Text style={[styles.legendLabel, { color: palette.text }]} numberOfLines={1}>
                    {meta.label}
                  </Text>
                  <Text style={[styles.legendCount, { color: palette.text }]}>
                    {counts[meta.id]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Tables Grid */}
        {showSkeleton ? (
          <View style={styles.grid}>
            {Array.from({ length: 12 }).map((_, idx) => (
              <SkeletonBox
                key={idx}
                width="31%"
                height={90}
                borderRadius={radii.md}
              />
            ))}
          </View>
        ) : filteredTables.length === 0 ? (
          <View style={styles.emptyCard}>
            <MaterialIcons name="table-restaurant" size={32} color={colors.outline} />
            <Text style={styles.emptyTitle}>
              {totalTables === 0
                ? 'No tables configured'
                : 'No tables match this status'}
            </Text>
            <Text style={styles.emptySub}>
              {totalTables === 0
                ? 'Ask your hotel manager to set the total table count in hotel settings.'
                : 'Tap "All" above to see every table on the floor.'}
            </Text>
          </View>
        ) : (
          <View style={styles.grid}>
            {filteredTables.map((item) => {
              const palette = STATUS_STYLES[item.status];
              const meta = getTableStatusMeta(item.status);
              return (
                <Pressable
                  key={item.code}
                  style={({ pressed }) => [
                    styles.tableBlock,
                    {
                      backgroundColor: palette.bg,
                      borderColor: item.hasWaiterCall ? colors.error : palette.border,
                    },
                    item.hasWaiterCall && styles.tableCallBorder,
                    pressed && styles.blockPressed,
                  ]}
                  onPress={() => setSelectedTable(item.code)}
                >
                  <View style={styles.tableTopRow}>
                    <Text style={[styles.tableCode, { color: palette.text }]}>
                      {item.code}
                    </Text>
                    {item.hasWaiterCall ? (
                      <MaterialIcons name="notifications-active" size={14} color={colors.error} />
                    ) : (
                      <View style={[styles.dotSmall, { backgroundColor: palette.dot }]} />
                    )}
                  </View>

                  <Text style={[styles.tableStatusText, { color: palette.text }]} numberOfLines={1}>
                    {meta.label}
                  </Text>

                  {item.session ? (
                    <Text style={[styles.tableAmount, { color: palette.text }]} numberOfLines={1}>
                      ₹{(item.session.totalAmount || 0).toFixed(0)}
                    </Text>
                  ) : (
                    <Text style={[styles.tableTapHint, { color: palette.text }]}>
                      Tap to update
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Table Action & Status Modal */}
      <Modal
        visible={!!selectedTableObj}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedTable(null)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={styles.modalDismissLayer}
            onPress={() => setSelectedTable(null)}
          />
          {selectedTableObj && (
            <View style={styles.modalSheet}>
              <View style={styles.modalHeader}>
                <View>
                  <Text style={styles.modalEyebrow}>TABLE CONTROL</Text>
                  <Text style={styles.modalTitle}>Table {selectedTableObj.code}</Text>
                </View>
                <Pressable
                  onPress={() => setSelectedTable(null)}
                  style={styles.closeBtn}
                >
                  <MaterialIcons name="close" size={20} color={colors.onSurface} />
                </Pressable>
              </View>

              {selectedTableObj.session && (
                <View style={styles.sessionBanner}>
                  <MaterialIcons name="person-outline" size={18} color={colors.primary} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.sessionGuest}>
                      {selectedTableObj.session.guestName || 'Active Table Guest'}
                    </Text>
                    <Text style={styles.sessionMeta}>
                      {(selectedTableObj.session.orders?.length ?? 0)} order(s) · ₹
                      {(selectedTableObj.session.totalAmount || 0).toFixed(2)}
                    </Text>
                  </View>
                  {selectedTableObj.hasWaiterCall && (
                    <View style={styles.callBadge}>
                      <Text style={styles.callBadgeText}>Calling</Text>
                    </View>
                  )}
                </View>
              )}

              <Text style={styles.modalSectionLabel}>Update Table Status</Text>
              <View style={styles.statusChoices}>
                {allStatusMetas.map((meta) => {
                  const palette = STATUS_STYLES[meta.id];
                  const isCurrent = selectedTableObj.status === meta.id;
                  return (
                    <Pressable
                      key={meta.id}
                      onPress={() => handleStatusChange(selectedTableObj.code, meta.id)}
                      style={[
                        styles.statusChoiceBtn,
                        {
                          backgroundColor: palette.bg,
                          borderColor: isCurrent ? palette.dot : palette.border,
                          borderWidth: isCurrent ? 2 : 1,
                        },
                      ]}
                    >
                      <View style={[styles.dot, { backgroundColor: palette.dot }]} />
                      <Text style={[styles.statusChoiceText, { color: palette.text }]}>
                        {meta.label}
                      </Text>
                      {isCurrent && (
                        <MaterialIcons name="check" size={16} color={palette.dot} />
                      )}
                    </Pressable>
                  );
                })}
              </View>

              <Pressable
                style={({ pressed }) => [styles.takeOrderBtn, pressed && styles.blockPressed]}
                onPress={() => {
                  const code = selectedTableObj.code;
                  setSelectedTable(null);
                  onTakeOrder(code);
                }}
              >
                <MaterialIcons name="add-shopping-cart" size={20} color={colors.onPrimary} />
                <Text style={styles.takeOrderBtnText}>
                  Take Order for {selectedTableObj.code}
                </Text>
              </Pressable>
            </View>
          )}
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
  summaryCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 14,
    gap: 12,
    ...shadows.card,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryTitle: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 15,
    color: colors.onSurface,
  },
  allChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLow,
  },
  allChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  allChipText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    color: colors.onSurface,
  },
  allChipTextActive: {
    color: colors.onPrimary,
  },
  legendGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  legendChip: {
    width: '48%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: radii.default,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dotSmall: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  legendLabel: {
    flex: 1,
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
  },
  legendCount: {
    fontFamily: fonts.monoMedium,
    fontSize: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  tableBlock: {
    width: '31%',
    flexGrow: 1,
    minWidth: 96,
    borderRadius: radii.md,
    borderWidth: 1,
    padding: 12,
    minHeight: 88,
    justifyContent: 'space-between',
    ...shadows.card,
  },
  tableCallBorder: {
    borderWidth: 2,
  },
  blockPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },
  tableTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tableCode: {
    fontFamily: fonts.monoMedium,
    fontSize: 15,
  },
  tableStatusText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 12,
    marginTop: 6,
  },
  tableAmount: {
    fontFamily: fonts.mono,
    fontSize: 11,
    opacity: 0.85,
  },
  tableTapHint: {
    fontFamily: fonts.body,
    fontSize: 10,
    opacity: 0.65,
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
  modalDismissLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  modalSheet: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.lg,
    padding: 20,
    gap: 14,
    ...shadows.overlay,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  modalEyebrow: {
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    color: colors.primary,
    letterSpacing: 0.6,
  },
  modalTitle: {
    fontFamily: fonts.headline,
    fontSize: 22,
    color: colors.onSurface,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sessionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surfaceContainerLow,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 12,
  },
  sessionGuest: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.onSurface,
  },
  sessionMeta: {
    fontFamily: fonts.mono,
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  callBadge: {
    backgroundColor: colors.error,
    borderRadius: radii.full,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  callBadgeText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 11,
    color: colors.onError,
  },
  modalSectionLabel: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    color: colors.onSurfaceVariant,
  },
  statusChoices: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statusChoiceBtn: {
    width: '48%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: radii.default,
  },
  statusChoiceText: {
    flex: 1,
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
  },
  takeOrderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    borderRadius: radii.default,
    paddingVertical: 14,
    marginTop: 4,
  },
  takeOrderBtnText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 15,
    color: colors.onPrimary,
  },
});
