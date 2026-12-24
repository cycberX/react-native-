import React, { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { colors, radii, shadows, typography } from '../../theme/tokens';

interface HotelItem {
  id: string;
  name: string;
  city: string;
  serviceType: 'dining' | 'hotel' | 'both';
  managerName: string;
  managerEmail: string;
  totalTables: number;
  totalRooms: number;
}

const INITIAL_HOTELS: HotelItem[] = [
  {
    id: 'h1',
    name: 'The Grand Conservatory',
    city: 'Mumbai, MH',
    serviceType: 'both',
    managerName: 'Aarav Mehta',
    managerEmail: 'aarav@grandconservatory.com',
    totalTables: 24,
    totalRooms: 38,
  },
  {
    id: 'h2',
    name: 'Emerald Courtyard',
    city: 'Pune, MH',
    serviceType: 'both',
    managerName: 'Priya Nair',
    managerEmail: 'priya@emeraldcourtyard.com',
    totalTables: 16,
    totalRooms: 20,
  },
  {
    id: 'h3',
    name: 'Alabaster Heritage',
    city: 'Jaipur, RJ',
    serviceType: 'dining',
    managerName: 'Rohan Verma',
    managerEmail: 'rohan@alabaster.com',
    totalTables: 18,
    totalRooms: 0,
  },
];

export function OwnerHotelsScreen() {
  const [hotels, setHotels] = useState<HotelItem[]>(INITIAL_HOTELS);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [managerName, setManagerName] = useState('');
  const [managerEmail, setManagerEmail] = useState('');
  const [tables, setTables] = useState('12');
  const [rooms, setRooms] = useState('20');
  const [serviceType, setServiceType] = useState<'dining' | 'hotel' | 'both'>('both');

  const filtered = hotels.filter(
    (h) =>
      h.name.toLowerCase().includes(search.toLowerCase()) ||
      h.city.toLowerCase().includes(search.toLowerCase()) ||
      h.managerName.toLowerCase().includes(search.toLowerCase())
  );

  const handleCreate = () => {
    if (!name.trim() || !city.trim() || !managerName.trim() || !managerEmail.trim()) {
      Alert.alert('Missing fields', 'Please fill hotel name, city, manager name, and email.');
      return;
    }
    const newHotel: HotelItem = {
      id: `h_${Date.now()}`,
      name: name.trim(),
      city: city.trim(),
      serviceType,
      managerName: managerName.trim(),
      managerEmail: managerEmail.trim(),
      totalTables: Number(tables) || 0,
      totalRooms: Number(rooms) || 0,
    };
    setHotels((prev) => [newHotel, ...prev]);
    setName('');
    setCity('');
    setManagerName('');
    setManagerEmail('');
    setTables('12');
    setRooms('20');
    setServiceType('both');
    setModalOpen(false);
  };

  const handleDelete = (hotel: HotelItem) => {
    Alert.alert(
      'Delete hotel?',
      `Remove "${hotel.name}" and its branch configuration?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => setHotels((prev) => prev.filter((h) => h.id !== hotel.id)),
        },
      ]
    );
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Search + Create Row */}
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
            onPress={() => setModalOpen(true)}
            style={({ pressed }) => [
              styles.addBtn,
              pressed && styles.addBtnPressed,
            ]}
          >
            <MaterialIcons name="add" size={20} color={colors.onPrimary} />
            <Text style={styles.addBtnText}>New</Text>
          </Pressable>
        </View>

        <Text style={styles.countText}>
          {filtered.length} {filtered.length === 1 ? 'property' : 'properties'} accessible
        </Text>

        {/* Hotels List */}
        <View style={styles.list}>
          {filtered.map((hotel) => (
            <View key={hotel.id} style={styles.card}>
              <View style={styles.cardTop}>
                <View style={styles.hotelIcon}>
                  <MaterialIcons name="apartment" size={20} color={colors.primary} />
                </View>
                <View style={styles.cardInfo}>
                  <Text style={styles.hotelName}>{hotel.name}</Text>
                  <Text style={styles.hotelCity}>{hotel.city}</Text>
                </View>
                <View style={styles.serviceBadge}>
                  <Text style={styles.serviceBadgeText}>
                    {hotel.serviceType === 'both'
                      ? 'Hotel + Dining'
                      : hotel.serviceType === 'dining'
                      ? 'Dining'
                      : 'Hotel'}
                  </Text>
                </View>
              </View>

              <View style={styles.managerRow}>
                <MaterialIcons name="manage-accounts" size={16} color={colors.primary} />
                <Text style={styles.managerText}>
                  Manager: <Text style={styles.managerBold}>{hotel.managerName}</Text>
                </Text>
                <Text style={styles.managerEmail} numberOfLines={1}>
                  {hotel.managerEmail}
                </Text>
              </View>

              <View style={styles.cardFooter}>
                <View style={styles.statsRow}>
                  <Text style={styles.statMono}>{hotel.totalTables} Tables</Text>
                  <Text style={styles.statDot}>·</Text>
                  <Text style={styles.statMono}>{hotel.totalRooms} Rooms</Text>
                </View>
                <Pressable
                  onPress={() => handleDelete(hotel)}
                  style={styles.deleteBtn}
                  hitSlop={8}
                  accessibilityLabel={`Delete ${hotel.name}`}
                >
                  <MaterialIcons name="delete-outline" size={18} color={colors.error} />
                </Pressable>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Create Hotel Modal (POST /api/v1/hotels/) */}
      <Modal
        visible={modalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setModalOpen(false)}
          />
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Create hotel & manager</Text>
              <Pressable onPress={() => setModalOpen(false)} hitSlop={8}>
                <MaterialIcons name="close" size={20} color={colors.onSurfaceVariant} />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.modalBody}>
              <View style={styles.field}>
                <Text style={styles.label}>Hotel name</Text>
                <TextInput
                  style={styles.input}
                  value={name}
                  onChangeText={setName}
                  placeholder="e.g. Sapphire Bay Resort"
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>City & state</Text>
                <TextInput
                  style={styles.input}
                  value={city}
                  onChangeText={setCity}
                  placeholder="e.g. Goa, GA"
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Service type</Text>
                <View style={styles.segmentRow}>
                  {(['both', 'dining', 'hotel'] as const).map((t) => (
                    <Pressable
                      key={t}
                      onPress={() => setServiceType(t)}
                      style={[
                        styles.segmentBtn,
                        serviceType === t && styles.segmentBtnActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.segmentText,
                          serviceType === t && styles.segmentTextActive,
                        ]}
                      >
                        {t === 'both' ? 'Both' : t === 'dining' ? 'Dining' : 'Hotel'}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
              <View style={styles.row2}>
                <View style={[styles.field, styles.flex1]}>
                  <Text style={styles.label}>Total tables</Text>
                  <TextInput
                    style={styles.input}
                    value={tables}
                    onChangeText={setTables}
                    keyboardType="number-pad"
                  />
                </View>
                <View style={[styles.field, styles.flex1]}>
                  <Text style={styles.label}>Total rooms</Text>
                  <TextInput
                    style={styles.input}
                    value={rooms}
                    onChangeText={setRooms}
                    keyboardType="number-pad"
                  />
                </View>
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Manager name</Text>
                <TextInput
                  style={styles.input}
                  value={managerName}
                  onChangeText={setManagerName}
                  placeholder="e.g. Vikram Rao"
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Manager email</Text>
                <TextInput
                  style={styles.input}
                  value={managerEmail}
                  onChangeText={setManagerEmail}
                  placeholder="manager@hotel.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <Pressable onPress={handleCreate} style={styles.submitBtn}>
                <Text style={styles.submitBtnText}>Create hotel</Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  container: { padding: 16, gap: 14, paddingBottom: 32 },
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
  searchInput: {
    flex: 1,
    ...typography.bodyMd,
    color: colors.onSurface,
    paddingVertical: 8,
  },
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
    gap: 12,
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
    borderTopWidth: 1,
    borderTopColor: colors.surfaceContainer,
    paddingTop: 10,
  },
  statsRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statMono: { ...typography.monoSm, color: colors.onSurface },
  statDot: { color: colors.outline },
  deleteBtn: {
    padding: 6,
    borderRadius: radii.sm,
    backgroundColor: colors.errorContainer,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(31, 27, 23, 0.45)',
    justifyContent: 'center',
    padding: 16,
  },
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
  modalBody: { padding: 18, gap: 14 },
  field: { gap: 6 },
  label: { ...typography.labelMd, color: colors.onSurface },
  input: {
    minHeight: 42,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    paddingHorizontal: 12,
    ...typography.bodyMd,
    color: colors.onSurface,
  },
  row2: { flexDirection: 'row', gap: 10 },
  flex1: { flex: 1 },
  segmentRow: { flexDirection: 'row', gap: 8 },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    alignItems: 'center',
  },
  segmentBtnActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  segmentText: { ...typography.labelMd, color: colors.onSurface },
  segmentTextActive: { color: colors.onPrimary },
  submitBtn: {
    marginTop: 6,
    minHeight: 46,
    borderRadius: radii.default,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnText: { ...typography.labelLg, color: colors.onPrimary },
});
