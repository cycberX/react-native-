import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { colors, radii, shadows, typography } from '../../theme/tokens';

interface OwnerDashboardScreenProps {
  onNavigate: (routeKey: string) => void;
}

const KPI_CARDS = [
  { label: 'Properties', value: '3', meta: 'All active', icon: 'apartment' as const, tone: 'primary' as const },
  { label: 'Active Staff', value: '42', meta: '36 present today', icon: 'groups' as const, tone: 'success' as const },
  { label: 'Live Orders', value: '14', meta: '3 awaiting prep', icon: 'room-service' as const, tone: 'warning' as const },
  { label: 'Today Revenue', value: '₹48,920', meta: '+12% vs yesterday', icon: 'payments' as const, tone: 'info' as const },
];

const PROPERTIES = [
  {
    id: 'h1',
    name: 'The Grand Conservatory',
    city: 'Mumbai, MH',
    managerName: 'Aarav Mehta',
    tables: 24,
    rooms: 38,
    status: 'Active',
  },
  {
    id: 'h2',
    name: 'Emerald Courtyard',
    city: 'Pune, MH',
    managerName: 'Priya Nair',
    tables: 16,
    rooms: 20,
    status: 'Active',
  },
  {
    id: 'h3',
    name: 'Alabaster Heritage',
    city: 'Jaipur, RJ',
    managerName: 'Rohan Verma',
    tables: 18,
    rooms: 26,
    status: 'Active',
  },
];

const QUICK_ACTIONS = [
  { key: 'owner_hotels', label: 'Create Hotel', icon: 'add-business' as const },
  { key: 'owner_staff', label: 'Manage Staff', icon: 'badge' as const },
  { key: 'owner_menu', label: 'Menu Catalog', icon: 'restaurant-menu' as const },
  { key: 'owner_sessions', label: 'Live Orders', icon: 'table-restaurant' as const },
];

export function OwnerDashboardScreen({ onNavigate }: OwnerDashboardScreenProps) {
  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* Greeting Banner */}
      <View style={styles.heroCard}>
        <View style={styles.heroTextWrap}>
          <Text style={styles.heroEyebrow}>OWNER WORKSPACE</Text>
          <Text style={styles.heroTitle}>Good evening, Elena</Text>
          <Text style={styles.heroSub}>
            Full control across hotels, staff, menus, and live guest sessions.
          </Text>
        </View>
        <View style={styles.heroActions}>
          <Pressable
            onPress={() => onNavigate('owner_hotels')}
            style={({ pressed }) => [
              styles.heroPrimaryBtn,
              pressed && styles.heroPrimaryBtnPressed,
            ]}
          >
            <MaterialIcons name="add" size={18} color={colors.primary} />
            <Text style={styles.heroPrimaryBtnText}>Add property</Text>
          </Pressable>
          <Pressable
            onPress={() => onNavigate('owner_sessions')}
            style={styles.heroSecondaryBtn}
          >
            <View style={styles.liveDot} />
            <Text style={styles.heroSecondaryBtnText}>14 live orders</Text>
          </Pressable>
        </View>
      </View>

      {/* KPI Grid */}
      <View style={styles.kpiGrid}>
        {KPI_CARDS.map((kpi) => (
          <View key={kpi.label} style={styles.kpiCard}>
            <View style={styles.kpiHeader}>
              <Text style={styles.kpiLabel}>{kpi.label}</Text>
              <View
                style={[
                  styles.kpiIconBox,
                  kpi.tone === 'success' && { backgroundColor: colors.successContainer },
                  kpi.tone === 'warning' && { backgroundColor: colors.warningContainer },
                  kpi.tone === 'info' && { backgroundColor: colors.infoContainer },
                  kpi.tone === 'primary' && { backgroundColor: colors.surfaceVariant },
                ]}
              >
                <MaterialIcons
                  name={kpi.icon}
                  size={16}
                  color={
                    kpi.tone === 'success'
                      ? colors.onSuccessContainer
                      : kpi.tone === 'warning'
                      ? colors.onWarningContainer
                      : kpi.tone === 'info'
                      ? colors.onInfoContainer
                      : colors.primary
                  }
                />
              </View>
            </View>
            <Text style={styles.kpiValue}>{kpi.value}</Text>
            <Text style={styles.kpiMeta}>{kpi.meta}</Text>
          </View>
        ))}
      </View>

      {/* Quick Actions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick actions</Text>
        <View style={styles.quickGrid}>
          {QUICK_ACTIONS.map((action) => (
            <Pressable
              key={action.key}
              onPress={() => onNavigate(action.key)}
              style={({ pressed }) => [
                styles.quickBtn,
                pressed && styles.quickBtnPressed,
              ]}
            >
              <View style={styles.quickIconWrap}>
                <MaterialIcons name={action.icon} size={20} color={colors.primary} />
              </View>
              <Text style={styles.quickLabel}>{action.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Active Properties */}
      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Your hotels</Text>
          <Pressable onPress={() => onNavigate('owner_hotels')} hitSlop={8}>
            <Text style={styles.viewAllLink}>View all →</Text>
          </Pressable>
        </View>

        <View style={styles.listGap}>
          {PROPERTIES.map((hotel) => (
            <Pressable
              key={hotel.id}
              onPress={() => onNavigate('owner_hotels')}
              style={({ pressed }) => [
                styles.hotelCard,
                pressed && styles.cardPressed,
              ]}
            >
              <View style={styles.hotelTop}>
                <View style={styles.hotelTitleWrap}>
                  <Text style={styles.hotelName}>{hotel.name}</Text>
                  <Text style={styles.hotelCity}>{hotel.city}</Text>
                </View>
                <View style={styles.statusPill}>
                  <View style={styles.statusDot} />
                  <Text style={styles.statusText}>{hotel.status}</Text>
                </View>
              </View>

              <View style={styles.hotelMetaRow}>
                <View style={styles.metaChip}>
                  <MaterialIcons name="person-outline" size={14} color={colors.onSurfaceVariant} />
                  <Text style={styles.metaText}>{hotel.managerName}</Text>
                </View>
                <View style={styles.metaChip}>
                  <MaterialIcons name="table-restaurant" size={14} color={colors.onSurfaceVariant} />
                  <Text style={styles.metaMono}>{hotel.tables} tables</Text>
                </View>
                <View style={styles.metaChip}>
                  <MaterialIcons name="hotel" size={14} color={colors.onSurfaceVariant} />
                  <Text style={styles.metaMono}>{hotel.rooms} rooms</Text>
                </View>
              </View>
            </Pressable>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.surface },
  container: { padding: 16, gap: 20, paddingBottom: 32 },
  heroCard: {
    borderRadius: radii.md,
    backgroundColor: colors.primary,
    padding: 18,
    gap: 16,
    ...shadows.card,
  },
  heroTextWrap: { gap: 4 },
  heroEyebrow: {
    ...typography.monoSm,
    color: colors.onPrimaryContainer,
    letterSpacing: 0.8,
  },
  heroTitle: { ...typography.headlineSm, color: colors.onPrimary },
  heroSub: { ...typography.bodySm, color: 'rgba(255, 255, 255, 0.82)' },
  heroActions: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  heroPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.default,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  heroPrimaryBtnPressed: { opacity: 0.9 },
  heroPrimaryBtnText: { ...typography.labelMd, color: colors.primary },
  heroSecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primaryContainer,
    borderRadius: radii.default,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: radii.full,
    backgroundColor: colors.secondaryContainer,
  },
  heroSecondaryBtnText: { ...typography.labelMd, color: colors.onPrimary },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  kpiCard: {
    flexBasis: '47%',
    flexGrow: 1,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 14,
    gap: 6,
    ...shadows.card,
  },
  kpiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  kpiLabel: { ...typography.labelMd, color: colors.onSurfaceVariant },
  kpiIconBox: {
    width: 28,
    height: 28,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiValue: {
    ...typography.headlineSm,
    color: colors.onSurface,
    fontVariant: ['tabular-nums'],
  },
  kpiMeta: { ...typography.labelSm, color: colors.onSurfaceVariant },
  section: { gap: 12 },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: { ...typography.titleMd, color: colors.onSurface },
  viewAllLink: { ...typography.labelMd, color: colors.primary },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  quickBtn: {
    flexBasis: '47%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 12,
  },
  quickBtnPressed: { backgroundColor: colors.surfaceContainerLow },
  quickIconWrap: {
    width: 34,
    height: 34,
    borderRadius: radii.default,
    backgroundColor: colors.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: { ...typography.labelMd, color: colors.onSurface, flex: 1 },
  listGap: { gap: 10 },
  hotelCard: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 14,
    gap: 10,
    ...shadows.card,
  },
  cardPressed: { backgroundColor: colors.surfaceContainerLow },
  hotelTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  hotelTitleWrap: { flex: 1, gap: 2 },
  hotelName: { ...typography.titleSm, color: colors.onSurface },
  hotelCity: { ...typography.bodySm, color: colors.onSurfaceVariant },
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
  hotelMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceContainer,
    paddingTop: 10,
  },
  metaChip: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { ...typography.labelSm, color: colors.onSurfaceVariant },
  metaMono: { ...typography.monoSm, color: colors.onSurfaceVariant },
});
