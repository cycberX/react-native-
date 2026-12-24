import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { colors, radii, shadows, typography } from '../../theme/tokens';

export function OwnerProfileScreen() {
  const [ownerName, setOwnerName] = useState('Elena Rostova');
  const [primaryPhone, setPrimaryPhone] = useState('+91 98200 11223');
  const [secondaryPhone, setSecondaryPhone] = useState('+91 98200 44556');
  const [headquarterAddress, setHeadquarterAddress] = useState(
    '14 Marine Drive, Nariman Point, Mumbai 400021'
  );
  const [personalAddress, setPersonalAddress] = useState(
    '7B Sea View Residency, Malabar Hill, Mumbai 400006'
  );
  const email = 'owner@hotelgroup.com';

  const handleSave = () => {
    Alert.alert('Profile updated', 'Your owner profile details have been saved.');
  };

  const initials = ownerName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.avatarCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials || 'OW'}</Text>
        </View>
        <View style={styles.avatarMeta}>
          <Text style={styles.userName}>{ownerName}</Text>
          <Text style={styles.userEmail}>{email}</Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleBadgeText}>OWNER</Text>
          </View>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Owner details</Text>

        {/* Owner name */}
        <View style={styles.field}>
          <Text style={styles.label}>Owner name</Text>
          <TextInput
            style={styles.input}
            value={ownerName}
            onChangeText={setOwnerName}
            placeholder="Enter owner name"
          />
        </View>

        {/* Email (read-only) */}
        <View style={styles.field}>
          <View style={styles.labelRow}>
            <Text style={styles.label}>Email</Text>
            <Text style={styles.readOnlyTag}>Read-only</Text>
          </View>
          <View style={[styles.input, styles.inputDisabled]}>
            <Text style={styles.disabledText}>{email}</Text>
            <MaterialIcons name="lock-outline" size={16} color={colors.outline} />
          </View>
        </View>

        {/* Primary phone */}
        <View style={styles.field}>
          <Text style={styles.label}>Primary phone</Text>
          <TextInput
            style={[styles.input, styles.monoInput]}
            value={primaryPhone}
            onChangeText={setPrimaryPhone}
            keyboardType="phone-pad"
            placeholder="+91 98200 00000"
          />
        </View>

        {/* Secondary phone */}
        <View style={styles.field}>
          <Text style={styles.label}>Secondary phone</Text>
          <TextInput
            style={[styles.input, styles.monoInput]}
            value={secondaryPhone}
            onChangeText={setSecondaryPhone}
            keyboardType="phone-pad"
            placeholder="+91 98200 00000"
          />
        </View>

        {/* Headquarter address */}
        <View style={styles.field}>
          <View style={styles.labelRow}>
            <Text style={styles.label}>Headquarter address</Text>
            <Text style={styles.ownerOnlyTag}>Owner only</Text>
          </View>
          <TextInput
            style={[styles.input, styles.multiline]}
            value={headquarterAddress}
            onChangeText={setHeadquarterAddress}
            multiline
            placeholder="Registered headquarter address"
          />
        </View>

        {/* Personal address */}
        <View style={styles.field}>
          <Text style={styles.label}>Personal address</Text>
          <TextInput
            style={[styles.input, styles.multiline]}
            value={personalAddress}
            onChangeText={setPersonalAddress}
            multiline
            placeholder="Your residential / personal address"
          />
        </View>

        <Pressable onPress={handleSave} style={styles.saveBtn}>
          <Text style={styles.saveBtnText}>Save changes</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.surface },
  container: { padding: 16, gap: 16, paddingBottom: 32 },
  avatarCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 16,
    ...shadows.card,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: radii.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { ...typography.titleLg, color: colors.onPrimary },
  avatarMeta: { flex: 1, gap: 4 },
  userName: { ...typography.titleMd, color: colors.onSurface },
  userEmail: { ...typography.monoSm, color: colors.onSurfaceVariant },
  roleBadge: {
    alignSelf: 'flex-start',
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceVariant,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  roleBadgeText: { ...typography.monoSm, color: colors.primary },
  card: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 16,
    gap: 14,
    ...shadows.card,
  },
  sectionTitle: { ...typography.titleMd, color: colors.onSurface },
  field: { gap: 6 },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { ...typography.labelMd, color: colors.onSurface },
  readOnlyTag: { ...typography.labelSm, color: colors.onSurfaceVariant },
  ownerOnlyTag: { ...typography.labelSm, color: colors.primary },
  input: {
    minHeight: 44,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    paddingHorizontal: 12,
    paddingVertical: 10,
    ...typography.bodyMd,
    color: colors.onSurface,
  },
  monoInput: { ...typography.monoMd, color: colors.onSurface },
  inputDisabled: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceContainerLow,
  },
  disabledText: { ...typography.bodyMd, color: colors.onSurfaceVariant },
  multiline: { minHeight: 72, textAlignVertical: 'top' },
  saveBtn: {
    marginTop: 4,
    minHeight: 46,
    borderRadius: radii.default,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: { ...typography.labelLg, color: colors.onPrimary },
});
