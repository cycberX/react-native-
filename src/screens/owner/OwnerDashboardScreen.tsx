import React from 'react';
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

import { HotelCardSkeleton } from '../../components/SkeletonLoader';
import { formatServiceType, OwnerHotel } from '../../types/owner';
import { colors, radii, shadows, typography } from '../../theme/tokens';

interface OwnerDashboardScreenProps {
  hotels: OwnerHotel[];
  loading?: boolean;
  refreshing?: boolean;
  deletingId?: string | null;
  error?: string | null;
  onRefresh?: () => void;
  onViewHotelDashboard: (hotel: OwnerHotel) => void;
  onEditHotel: (hotel: OwnerHotel) => void;
  onDeleteHotel: (hotelId: string) => void;
  onCreateHotel: () => void;
}

export function OwnerDashboardScreen({
  hotels,
  loading = false,
  refreshing = false,
  deletingId = null,
  error = null,
  onRefresh,
  onViewHotelDashboard,
  onEditHotel,
  onDeleteHotel,
  onCreateHotel,
}: OwnerDashboardScreenProps) {
  const confirmDelete = (hotel: OwnerHotel) => {
    Alert.alert(
      'Delete hotel?',
      `Permanently remove "${hotel.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => onDeleteHotel(hotel.id),
        },
      ]
    );
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        ) : undefined
      }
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

      {error ? (
        <View style={styles.errorBanner}>
          <MaterialIcons name="error-outline" size={18} color={colors.error} />
          <Text style={styles.errorText}>{error}</Text>
          {onRefresh ? (
            <Pressable onPress={onRefresh} hitSlop={6}>
              <Text style={styles.retryText}>Retry</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {loading && hotels.length === 0 ? (
        <HotelCardSkeleton count={3} />
      ) : hotels.length === 0 ? (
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
                {hotel.gstNo ? (
                  <View style={styles.gstBadge}>
                    <Text style={styles.gstText}>GST: {hotel.gstNo}</Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.actionsRow}>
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

                <Pressable
                  onPress={() => onEditHotel(hotel)}
                  style={styles.editBtn}
                  hitSlop={6}
                  accessibilityLabel={`Edit ${hotel.name}`}
                >
                  <MaterialIcons name="edit" size={18} color={colors.primary} />
                </Pressable>

                <Pressable
                  onPress={() => confirmDelete(hotel)}
                  disabled={deletingId === hotel.id}
                  style={styles.deleteBtn}
                  hitSlop={6}
                  accessibilityLabel={`Delete ${hotel.name}`}
                >
                  {deletingId === hotel.id ? (
                    <ActivityIndicator size="small" color={colors.error} />
                  ) : (
                    <MaterialIcons name="delete-outline" size={18} color={colors.error} />
                  )}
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
  scroll: { flex: 1, backgroundColor: colors.surface },
  container: { padding: 16, gap: 16, paddingBottom: 108 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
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
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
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
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceContainer,
    paddingTop: 12,
    alignItems: 'center',
  },
  metaChip: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { ...typography.labelSm, color: colors.onSurfaceVariant },
  metaMono: { ...typography.monoSm, color: colors.onSurfaceVariant },
  gstBadge: {
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceContainerLow,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  gstText: { ...typography.monoSm, fontSize: 10, color: colors.primary },
  actionsRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  viewDashboardBtn: {
    flex: 1,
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
  editBtn: {
    width: 44,
    height: 44,
    borderRadius: radii.default,
    backgroundColor: colors.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtn: {
    width: 44,
    height: 44,
    borderRadius: radii.default,
    backgroundColor: colors.errorContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
