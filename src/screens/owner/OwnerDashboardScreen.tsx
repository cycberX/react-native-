import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { formatServiceType, OwnerHotel } from '../../types/owner';
import { colors, radii, shadows, typography } from '../../theme/tokens';

interface OwnerDashboardScreenProps {
  hotels: OwnerHotel[];
  onViewHotelDashboard: (hotel: OwnerHotel) => void;
  onCreateHotel: () => void;
}

export function OwnerDashboardScreen({
  hotels,
  onViewHotelDashboard,
  onCreateHotel,
}: OwnerDashboardScreenProps) {
  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerRow}>
        <Text style={styles.heading}>Your hotels</Text>
        <Pressable
          onPress={onCreateHotel}
          style={({ pressed }) => [
            styles.createBtn,
            pressed && styles.createBtnPressed,
          ]}
        >
          <MaterialIcons name="add" size={18} color={colors.onPrimary} />
          <Text style={styles.createBtnText}>Create hotel</Text>
        </Pressable>
      </View>

      {hotels.length === 0 ? (
        <View style={styles.emptyCard}>
          <MaterialIcons name="apartment" size={32} color={colors.outline} />
          <Text style={styles.emptyTitle}>No hotels yet</Text>
          <Text style={styles.emptySub}>
            Create your first hotel to start managing tables, rooms, and staff.
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {hotels.map((hotel) => (
            <View key={hotel.id} style={styles.card}>
              <View style={styles.cardTop}>
                <View style={styles.iconBox}>
                  <MaterialIcons name="apartment" size={22} color={colors.primary} />
                </View>
                <View style={styles.info}>
                  <Text style={styles.hotelName}>{hotel.name}</Text>
                  <Text style={styles.locationText}>
                    {hotel.city} · {hotel.pinCode}
                  </Text>
                </View>
                <View style={styles.statusPill}>
                  <View style={styles.statusDot} />
                  <Text style={styles.statusText}>{hotel.status}</Text>
                </View>
              </View>

              <View style={styles.metaRow}>
                <View style={styles.metaChip}>
                  <MaterialIcons name="room-service" size={14} color={colors.onSurfaceVariant} />
                  <Text style={styles.metaText}>{formatServiceType(hotel.serviceType)}</Text>
                </View>
                {hotel.totalTables > 0 ? (
                  <View style={styles.metaChip}>
                    <MaterialIcons name="table-restaurant" size={14} color={colors.onSurfaceVariant} />
                    <Text style={styles.metaMono}>{hotel.totalTables} tables</Text>
                  </View>
                ) : null}
                {hotel.totalRooms > 0 ? (
                  <View style={styles.metaChip}>
                    <MaterialIcons name="hotel" size={14} color={colors.onSurfaceVariant} />
                    <Text style={styles.metaMono}>{hotel.totalRooms} rooms</Text>
                  </View>
                ) : null}
              </View>

              <Pressable
                onPress={() => onViewHotelDashboard(hotel)}
                style={({ pressed }) => [
                  styles.viewDashboardBtn,
                  pressed && styles.viewDashboardBtnPressed,
                ]}
              >
                <Text style={styles.viewDashboardText}>View dashboard</Text>
                <MaterialIcons name="arrow-forward" size={16} color={colors.onPrimary} />
              </Pressable>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.surface },
  container: { padding: 16, gap: 16, paddingBottom: 32 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  heading: { ...typography.headlineSm, color: colors.onSurface },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    borderRadius: radii.default,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  createBtnPressed: { backgroundColor: colors.primaryContainer },
  createBtnText: { ...typography.labelMd, color: colors.onPrimary },
  emptyCard: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 28,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { ...typography.titleMd, color: colors.onSurface },
  emptySub: { ...typography.bodySm, color: colors.onSurfaceVariant, textAlign: 'center' },
  list: { gap: 14 },
  card: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 16,
    gap: 14,
    ...shadows.card,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: radii.default,
    backgroundColor: colors.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { flex: 1, gap: 2 },
  hotelName: { ...typography.titleMd, color: colors.onSurface },
  locationText: { ...typography.bodySm, color: colors.onSurfaceVariant },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: radii.sm,
    backgroundColor: colors.successContainer,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  statusDot: { width: 5, height: 5, borderRadius: radii.full, backgroundColor: colors.success },
  statusText: { ...typography.labelSm, color: colors.onSuccessContainer },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceContainer,
    paddingTop: 12,
  },
  metaChip: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { ...typography.labelSm, color: colors.onSurfaceVariant },
  metaMono: { ...typography.monoSm, color: colors.onSurfaceVariant },
  viewDashboardBtn: {
    minHeight: 44,
    borderRadius: radii.default,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  viewDashboardBtnPressed: { backgroundColor: colors.primaryContainer },
  viewDashboardText: { ...typography.labelLg, color: colors.onPrimary },
});
