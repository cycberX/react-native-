import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { formatServiceType, OwnerHotel } from '../../types/owner';
import { colors, radii, shadows, typography } from '../../theme/tokens';

interface OwnerHotelsScreenProps {
  hotels: OwnerHotel[];
  loading?: boolean;
  refreshing?: boolean;
  deletingId?: string | null;
  onRefresh?: () => void;
  onCreateHotelPress: () => void;
  onViewDashboard: (hotel: OwnerHotel) => void;
  onDeleteHotel: (hotelId: string) => void;
}

export function OwnerHotelsScreen({
  hotels,
  loading = false,
  refreshing = false,
  deletingId = null,
  onRefresh,
  onCreateHotelPress,
  onViewDashboard,
  onDeleteHotel,
}: OwnerHotelsScreenProps) {
  const [search, setSearch] = useState('');

  const filtered = hotels.filter(
    (h) =>
      h.name.toLowerCase().includes(search.toLowerCase()) ||
      h.city.toLowerCase().includes(search.toLowerCase()) ||
      h.managerName.toLowerCase().includes(search.toLowerCase())
  );

  const confirmDelete = (hotel: OwnerHotel) => {
    Alert.alert(
      'Delete hotel?',
      `Permanently remove "${hotel.name}" and its branch configuration?`,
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
      style={styles.screen}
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
      <View style={styles.toolbar}>
        <View style={styles.searchBox}>
          <MaterialIcons name="search" size={18} color={colors.onSurfaceVariant} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search hotels or managers..."
            placeholderTextColor="rgba(64, 73, 69, 0.6)"
          />
        </View>
        <Pressable
          onPress={onCreateHotelPress}
          style={({ pressed }) => [styles.addBtn, pressed && styles.addBtnPressed]}
        >
          <MaterialIcons name="add" size={20} color={colors.onPrimary} />
          <Text style={styles.addBtnText}>New</Text>
        </Pressable>
      </View>

      <Text style={styles.countText}>
        {loading && hotels.length === 0
          ? 'Loading properties...'
          : `${filtered.length} ${filtered.length === 1 ? 'property' : 'properties'}`}
      </Text>

      <View style={styles.list}>
        {filtered.map((hotel) => (
          <View key={hotel.id} style={styles.card}>
            <View style={styles.cardTop}>
              <View style={styles.hotelIcon}>
                <MaterialIcons name="apartment" size={20} color={colors.primary} />
              </View>
              <View style={styles.cardInfo}>
                <Text style={styles.hotelName}>{hotel.name}</Text>
                <Text style={styles.hotelCity}>
                  {hotel.city} · {hotel.pinCode}
                </Text>
              </View>
              <View style={styles.serviceBadge}>
                <Text style={styles.serviceBadgeText}>
                  {formatServiceType(hotel.serviceType)}
                </Text>
              </View>
            </View>

            <Text style={styles.addressText}>{hotel.fullAddress}</Text>

            <View style={styles.managerRow}>
              <MaterialIcons name="manage-accounts" size={16} color={colors.primary} />
              <Text style={styles.managerText}>
                Manager: <Text style={styles.managerBold}>{hotel.managerName}</Text>
              </Text>
              {hotel.managerEmail ? (
                <Text style={styles.managerEmail} numberOfLines={1}>
                  {hotel.managerEmail}
                </Text>
              ) : null}
            </View>

            <View style={styles.cardFooter}>
              <View style={styles.statsRow}>
                {hotel.totalTables > 0 ? (
                  <Text style={styles.statMono}>{hotel.totalTables} Tables</Text>
                ) : null}
                {hotel.totalTables > 0 && hotel.totalRooms > 0 ? (
                  <Text style={styles.statDot}>·</Text>
                ) : null}
                {hotel.totalRooms > 0 ? (
                  <Text style={styles.statMono}>{hotel.totalRooms} Rooms</Text>
                ) : null}
              </View>

              <View style={styles.actionsRow}>
                <Pressable onPress={() => onViewDashboard(hotel)} style={styles.viewBtn}>
                  <Text style={styles.viewBtnText}>View dashboard</Text>
                </Pressable>
                <Pressable
                  onPress={() => confirmDelete(hotel)}
                  disabled={deletingId === hotel.id}
                  style={styles.deleteBtn}
                  hitSlop={8}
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
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  container: { padding: 16, gap: 14, paddingBottom: 108 },
  toolbar: { flexDirection: 'row', gap: 10 },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    paddingHorizontal: 12,
  },
  searchInput: { flex: 1, ...typography.bodyMd, color: colors.onSurface, paddingVertical: 8 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 44,
    borderRadius: radii.default,
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
  },
  addBtnPressed: { backgroundColor: colors.primaryContainer },
  addBtnText: { ...typography.labelLg, color: colors.onPrimary },
  countText: { ...typography.labelSm, color: colors.onSurfaceVariant },
  list: { gap: 12 },
  card: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 14,
    gap: 10,
    ...shadows.card,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  hotelIcon: {
    width: 40,
    height: 40,
    borderRadius: radii.default,
    backgroundColor: colors.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardInfo: { flex: 1 },
  hotelName: { ...typography.titleSm, color: colors.onSurface },
  hotelCity: { ...typography.bodySm, color: colors.onSurfaceVariant },
  serviceBadge: {
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceContainerHigh,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  serviceBadgeText: { ...typography.labelSm, color: colors.onSurface },
  addressText: { ...typography.bodySm, color: colors.onSurfaceVariant },
  managerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surfaceContainerLow,
    borderRadius: radii.default,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexWrap: 'wrap',
  },
  managerText: { ...typography.bodySm, color: colors.onSurfaceVariant },
  managerBold: { ...typography.labelMd, color: colors.onSurface },
  managerEmail: { ...typography.monoSm, color: colors.onSurfaceVariant, flex: 1, textAlign: 'right' },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceContainer,
    paddingTop: 10,
  },
  statsRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  statMono: { ...typography.monoSm, color: colors.onSurface },
  statDot: { color: colors.outline },
  actionsRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  viewBtn: {
    borderRadius: radii.default,
    backgroundColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  viewBtnText: { ...typography.labelSm, color: colors.onPrimary },
  deleteBtn: {
    padding: 6,
    borderRadius: radii.sm,
    backgroundColor: colors.errorContainer,
  },
});
