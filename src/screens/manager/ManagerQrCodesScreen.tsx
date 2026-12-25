import React, { useMemo, useState } from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { QrCodeSvg } from '../../components/QrCodeSvg';

import { colors, radii, shadows, typography } from '../../theme/tokens';

const QR_BASE_URL = 'https://hotel-managment-phi.vercel.app';

interface QrEntry {
  id: string;
  label: string;
  type: 'Table' | 'Room';
  number: string;
  url: string;
}

interface ManagerQrCodesScreenProps {
  hotelSlug: string;
  hotelName?: string;
  totalTables: number;
  totalRooms: number;
}

export function ManagerQrCodesScreen({
  hotelSlug,
  hotelName = 'Hotel',
  totalTables,
  totalRooms,
}: ManagerQrCodesScreenProps) {
  const [filter, setFilter] = useState<'All' | 'Table' | 'Room'>('All');
  const [search, setSearch] = useState('');

  const safeSlug = hotelSlug || 'hotel';

  const allQrs = useMemo<QrEntry[]>(() => {
    const list: QrEntry[] = [];
    for (let i = 1; i <= Math.max(0, totalTables); i++) {
      const num = String(i).padStart(2, '0');
      list.push({
        id: `t_${num}`,
        label: `Table ${num}`,
        type: 'Table',
        number: num,
        url: `${QR_BASE_URL}/h/${safeSlug}/menu?table=${num}`,
      });
    }
    for (let i = 1; i <= Math.max(0, totalRooms); i++) {
      const num = String(i).padStart(2, '0');
      list.push({
        id: `r_${num}`,
        label: `Room ${num}`,
        type: 'Room',
        number: num,
        url: `${QR_BASE_URL}/h/${safeSlug}/menu?room=${num}`,
      });
    }
    return list;
  }, [safeSlug, totalTables, totalRooms]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allQrs.filter((item) => {
      const matchesType = filter === 'All' || item.type === filter;
      const matchesSearch =
        !q ||
        item.label.toLowerCase().includes(q) ||
        item.number.includes(q);
      return matchesType && matchesSearch;
    });
  }, [allQrs, filter, search]);

  const handleShare = async (entry: QrEntry) => {
    try {
      await Share.share({
        title: `${hotelName} · ${entry.label}`,
        message: `${hotelName} - ${entry.label} Menu: ${entry.url}`,
        url: entry.url,
      });
    } catch {
      // user cancelled share
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>{hotelName}</Text>
        <Text style={styles.summarySub}>
          {totalTables} Tables · {totalRooms} Rooms · /h/{safeSlug}
        </Text>
      </View>

      <View style={styles.filterRow}>
        {(['All', 'Table', 'Room'] as const).map((f) => {
          const count =
            f === 'All'
              ? allQrs.length
              : f === 'Table'
              ? totalTables
              : totalRooms;
          return (
            <Pressable
              key={f}
              onPress={() => setFilter(f)}
              style={[styles.chip, filter === f && styles.chipActive]}
            >
              <Text style={[styles.chipText, filter === f && styles.chipTextActive]}>
                {f} ({count})
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.searchBox}>
        <MaterialIcons name="search" size={18} color={colors.onSurfaceVariant} />
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Search table or room number (e.g. 05)..."
          placeholderTextColor="rgba(64, 73, 69, 0.6)"
        />
      </View>

      {visible.length === 0 ? (
        <View style={styles.emptyCard}>
          <MaterialIcons name="qr-code-2" size={32} color={colors.outline} />
          <Text style={styles.emptyText}>
            No QR codes match. Check your hotel&apos;s table and room counts.
          </Text>
        </View>
      ) : (
        <View style={styles.grid}>
          {visible.map((q) => (
            <View key={q.id} style={styles.card}>
              <View style={styles.qrPreview}>
                <QrCodeSvg
                  value={q.url}
                  size={104}
                  color={colors.primary}
                  backgroundColor={colors.surfaceContainerLowest}
                />
              </View>
              <Text style={styles.qrLabel}>{q.label}</Text>
              <Text style={styles.qrUrl} numberOfLines={2}>
                {q.url}
              </Text>
              <View style={styles.actions}>
                <Pressable
                  onPress={() => void handleShare(q)}
                  style={styles.actionBtn}
                >
                  <MaterialIcons name="share" size={15} color={colors.primary} />
                  <Text style={styles.actionBtnText}>Share</Text>
                </Pressable>
                <Pressable
                  onPress={() => void Linking.openURL(q.url)}
                  style={styles.actionBtn}
                >
                  <MaterialIcons name="open-in-new" size={15} color={colors.primary} />
                  <Text style={styles.actionBtnText}>Open</Text>
                </Pressable>
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  container: { padding: 16, gap: 12, paddingBottom: 108 },
  summaryCard: {
    borderRadius: radii.default,
    backgroundColor: colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 12,
    gap: 2,
  },
  summaryTitle: { ...typography.titleSm, color: colors.onSurface },
  summarySub: { ...typography.monoSm, color: colors.primary },
  filterRow: { flexDirection: 'row', gap: 8 },
  chip: {
    flex: 1,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    paddingVertical: 8,
    alignItems: 'center',
    backgroundColor: colors.surfaceContainerLowest,
  },
  chipActive: { borderColor: colors.primary, backgroundColor: colors.primary },
  chipText: { ...typography.labelSm, color: colors.onSurfaceVariant },
  chipTextActive: { color: colors.onPrimary },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 42,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    paddingHorizontal: 12,
  },
  searchInput: { flex: 1, ...typography.bodySm, color: colors.onSurface },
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
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  card: {
    flexBasis: '47%',
    flexGrow: 1,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 12,
    alignItems: 'center',
    gap: 6,
    ...shadows.card,
  },
  qrPreview: {
    padding: 8,
    borderRadius: radii.default,
    backgroundColor: colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: colors.surfaceContainer,
  },
  qrLabel: { ...typography.titleSm, color: colors.onSurface },
  qrUrl: { ...typography.monoSm, fontSize: 9, color: colors.onSurfaceVariant, textAlign: 'center' },
  actions: { flexDirection: 'row', gap: 6, marginTop: 4, width: '100%' },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceVariant,
    paddingVertical: 6,
  },
  actionBtnText: { ...typography.labelSm, color: colors.primary },
});
