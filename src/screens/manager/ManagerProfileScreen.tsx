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

export function ManagerProfileScreen() {
  const [name, setName] = useState('Aarav Mehta');
  const [phone, setPhone] = useState('+91 98111 22334');
  const email = 'manager@grandconservatory.com';

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.avatarCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>AM</Text>
        </View>
        <View style={styles.meta}>
          <Text style={styles.userName}>{name}</Text>
          <Text style={styles.userEmail}>{email}</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>MANAGER · THE GRAND CONSERVATORY</Text>
          </View>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Profile details</Text>
        <View style={styles.field}>
          <Text style={styles.label}>Full name</Text>
          <TextInput style={styles.input} value={name} onChangeText={setName} />
        </View>
        <View style={styles.field}>
          <View style={styles.labelRow}>
            <Text style={styles.label}>Email</Text>
            <Text style={styles.tag}>Read-only</Text>
          </View>
          <View style={[styles.input, styles.disabled]}>
            <Text style={styles.disabledText}>{email}</Text>
            <MaterialIcons name="lock-outline" size={16} color={colors.outline} />
          </View>
        </View>
        <View style={styles.field}>
          <Text style={styles.label}>Phone</Text>
          <TextInput style={[styles.input, styles.mono]} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        </View>
        <Pressable
          onPress={() => Alert.alert('Saved', 'Manager profile updated.')}
          style={styles.saveBtn}
        >
          <Text style={styles.saveBtnText}>Save changes</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  container: { padding: 16, gap: 16, paddingBottom: 108 },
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
    width: 52,
    height: 52,
    borderRadius: radii.full,
    backgroundColor: colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { ...typography.titleMd, color: colors.onPrimary },
  meta: { flex: 1, gap: 3 },
  userName: { ...typography.titleMd, color: colors.onSurface },
  userEmail: { ...typography.monoSm, color: colors.onSurfaceVariant },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceVariant,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  badgeText: { ...typography.monoSm, fontSize: 10, color: colors.primary },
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
  labelRow: { flexDirection: 'row', justifyContent: 'space-between' },
  label: { ...typography.labelMd, color: colors.onSurface },
  tag: { ...typography.labelSm, color: colors.onSurfaceVariant },
  input: {
    minHeight: 44,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    paddingHorizontal: 12,
    paddingVertical: 10,
    ...typography.bodyMd,
    color: colors.onSurface,
  },
  mono: { ...typography.monoMd },
  disabled: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceContainerLow,
  },
  disabledText: { ...typography.bodyMd, color: colors.onSurfaceVariant },
  saveBtn: {
    minHeight: 46,
    borderRadius: radii.default,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: { ...typography.labelLg, color: colors.onPrimary },
});
