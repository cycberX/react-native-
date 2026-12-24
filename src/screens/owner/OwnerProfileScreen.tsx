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
  const [name, setName] = useState('Elena Rostova');
  const [phone, setPhone] = useState('+91 98200 11223');
  const [headquarterAddress, setHeadquarterAddress] = useState(
    '14 Marine Drive, Nariman Point, Mumbai 400021'
  );
  const email = 'owner@hotelgroup.com';

  const handleSave = () => {
    Alert.alert('Profile updated', 'Your owner profile changes have been saved.');
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.avatarCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>ER</Text>
        </View>
        <View style={styles.avatarMeta}>
          <Text style={styles.userName}>{name}</Text>
          <Text style={styles.userEmail}>{email}</Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleBadgeText}>OWNER</Text>
          </View>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Account details</Text>

        <View style={styles.field}>
          <Text style={styles.label}>Full name</Text>
          <TextInput style={styles.input} value={name} onChangeText={setName} />
        </View>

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

        <View style={styles.field}>
          <Text style={styles.label}>Phone</Text>
          <TextInput
            style={styles.input}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />
        </View>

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
