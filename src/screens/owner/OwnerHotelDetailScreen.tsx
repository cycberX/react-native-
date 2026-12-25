import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { formatServiceType, OwnerHotel } from '../../types/owner';
import { colors, radii, shadows, typography } from '../../theme/tokens';

interface OwnerHotelDetailScreenProps {
  hotel: OwnerHotel;
  onBack: () => void;
}

export function OwnerHotelDetailScreen({ hotel, onBack }: OwnerHotelDetailScreenProps) {
  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <Pressable onPress={onBack} style={styles.backRow} hitSlop={8}>
        <MaterialIcons name="arrow-back" size={18} color={colors.primary} />
        <Text style={styles.backText}>Back to hotels</Text>
      </Pressable>

      <View style={styles.heroCard}>
        <View style={styles.heroTop}>
          <Text style={styles.eyebrow}>{formatServiceType(hotel.serviceType).toUpperCase()}</Text>
          <View style={styles.statusPill}>
            <Text style={styles.statusText}>{hotel.status}</Text>
          </View>
        </View>
        <Text style={styles.hotelName}>{hotel.name}</Text>
        <Text style={styles.address}>
          {hotel.fullAddress} · {hotel.city} {hotel.pinCode}
        </Text>
      </View>

      <View style={styles.kpiRow}>
        {hotel.totalTables > 0 ? (
          <View style={styles.kpiCard}>
            <MaterialIcons name="table-restaurant" size={20} color={colors.primary} />
            <Text style={styles.kpiVal}>{hotel.totalTables}</Text>
            <Text style={styles.kpiLabel}>Tables</Text>
          </View>
        ) : null}
        {hotel.totalRooms > 0 ? (
          <View style={styles.kpiCard}>
            <MaterialIcons name="hotel" size={20} color={colors.primary} />
            <Text style={styles.kpiVal}>{hotel.totalRooms}</Text>
            <Text style={styles.kpiLabel}>Rooms</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Assigned manager</Text>
        <View style={styles.managerRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {hotel.managerName
                .split(' ')
                .filter(Boolean)
                .slice(0, 2)
                .map((p) => p[0].toUpperCase())
                .join('')}
            </Text>
          </View>
          <View style={styles.managerMeta}>
            <Text style={styles.managerName}>{hotel.managerName}</Text>
            <Text style={styles.managerEmail}>{hotel.managerEmail}</Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.surface },
  container: { padding: 16, gap: 16, paddingBottom: 108 },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
  backText: { ...typography.labelMd, color: colors.primary },
  heroCard: {
    borderRadius: radii.md,
    backgroundColor: colors.primary,
    padding: 18,
    gap: 8,
    ...shadows.card,
  },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  eyebrow: { ...typography.monoSm, color: colors.onPrimaryContainer },
  statusPill: {
    borderRadius: radii.sm,
    backgroundColor: colors.successContainer,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  statusText: { ...typography.labelSm, color: colors.onSuccessContainer },
  hotelName: { ...typography.headlineSm, color: colors.onPrimary },
  address: { ...typography.bodySm, color: 'rgba(255, 255, 255, 0.85)' },
  kpiRow: { flexDirection: 'row', gap: 12 },
  kpiCard: {
    flex: 1,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 16,
    alignItems: 'center',
    gap: 4,
    ...shadows.card,
  },
  kpiVal: { ...typography.headlineSm, color: colors.onSurface, fontVariant: ['tabular-nums'] },
  kpiLabel: { ...typography.labelSm, color: colors.onSurfaceVariant },
  card: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 16,
    gap: 12,
    ...shadows.card,
  },
  sectionTitle: { ...typography.titleSm, color: colors.onSurface },
  managerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { ...typography.labelMd, color: colors.primary },
  managerMeta: { flex: 1, gap: 2 },
  managerName: { ...typography.titleSm, color: colors.onSurface },
  managerEmail: { ...typography.monoSm, color: colors.onSurfaceVariant },
});
