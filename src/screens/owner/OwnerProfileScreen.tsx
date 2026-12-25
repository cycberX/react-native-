import React, { useCallback, useEffect, useState } from 'react';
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

import { apiRegistry, getApiErrorMessage } from '../../api';
import { ProfileSkeleton } from '../../components/SkeletonLoader';
import { useAuth } from '../../context/AuthContext';
import { colors, radii, shadows, typography } from '../../theme/tokens';

export function OwnerProfileScreen() {
  const { user, updateProfile } = useAuth();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [ownerName, setOwnerName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [role, setRole] = useState<string>(user?.role || 'owner');
  const [primaryPhone, setPrimaryPhone] = useState('');
  const [secondaryPhone, setSecondaryPhone] = useState('');
  const [headquarterAddress, setHeadquarterAddress] = useState('');
  const [personalAddress, setPersonalAddress] = useState('');

  const fetchProfile = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const res = await apiRegistry.profile.get();
      const p = res.data;
      setOwnerName(p.name || '');
      setEmail(p.email || '');
      setRole(p.role || 'owner');
      setPrimaryPhone(p.phone || '');
      setSecondaryPhone(p.secondaryPhone || '');
      setHeadquarterAddress(p.headquarterAddress || '');
      setPersonalAddress(p.personalAddress || '');
      updateProfile({
        name: p.name,
        email: p.email,
      });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load profile.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [updateProfile]);

  useEffect(() => {
    void fetchProfile(false);
  }, [fetchProfile]);

  const handleSave = async () => {
    const trimmedName = ownerName.trim();
    if (!trimmedName) {
      Alert.alert('Required', 'Owner name cannot be empty.');
      return;
    }

    const trimmedPersonal = personalAddress.trim();
    const trimmedHq = headquarterAddress.trim();

    if (trimmedPersonal && trimmedPersonal.length < 3) {
      Alert.alert('Invalid address', 'Personal address must be at least 3 characters.');
      return;
    }
    if (trimmedHq && trimmedHq.length < 3) {
      Alert.alert('Invalid address', 'Headquarter address must be at least 3 characters.');
      return;
    }

    setSaving(true);
    try {
      const res = await apiRegistry.profile.update({
        name: trimmedName,
        phone: primaryPhone.trim() || null,
        secondaryPhone: secondaryPhone.trim() || null,
        personalAddress: trimmedPersonal || null,
        ...(role === 'owner' ? { headquarterAddress: trimmedHq || null } : {}),
      });
      const updated = res.data;
      setOwnerName(updated.name || trimmedName);
      setPrimaryPhone(updated.phone || '');
      setSecondaryPhone(updated.secondaryPhone || '');
      setPersonalAddress(updated.personalAddress || '');
      setHeadquarterAddress(updated.headquarterAddress || '');
      updateProfile({ name: updated.name || trimmedName });
      Alert.alert('Profile updated', res.message || 'Your profile details have been saved.');
    } catch (err) {
      Alert.alert('Update failed', getApiErrorMessage(err, 'Could not update profile.'));
    } finally {
      setSaving(false);
    }
  };

  const initials = (ownerName || email || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  if (loading) {
    return (
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <ProfileSkeleton />
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void fetchProfile(true)}
          colors={[colors.primary]}
          tintColor={colors.primary}
        />
      }
    >
      {error ? (
        <View style={styles.errorBanner}>
          <MaterialIcons name="error-outline" size={18} color={colors.error} />
          <Text style={styles.errorBannerText}>{error}</Text>
          <Pressable onPress={() => void fetchProfile(false)} hitSlop={6}>
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={styles.avatarCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials || 'OW'}</Text>
        </View>
        <View style={styles.avatarMeta}>
          <Text style={styles.userName}>{ownerName || '—'}</Text>
          <Text style={styles.userEmail}>{email || '—'}</Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleBadgeText}>{String(role).toUpperCase()}</Text>
          </View>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Profile details</Text>

        <View style={styles.field}>
          <Text style={styles.label}>
            {role === 'owner' ? 'Owner name' : 'Full name'}
          </Text>
          <TextInput
            style={styles.input}
            value={ownerName}
            onChangeText={setOwnerName}
            placeholder="Enter your name"
            placeholderTextColor="rgba(64, 73, 69, 0.6)"
          />
        </View>

        {/* Email (read-only) */}
        <View style={styles.field}>
          <View style={styles.labelRow}>
            <Text style={styles.label}>Email</Text>
            <Text style={styles.readOnlyTag}>Read-only</Text>
          </View>
          <View style={[styles.input, styles.inputDisabled]}>
            <Text style={styles.disabledText}>{email || '—'}</Text>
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
            placeholder="Add primary phone"
            placeholderTextColor="rgba(64, 73, 69, 0.6)"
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
            placeholder="Add secondary phone"
            placeholderTextColor="rgba(64, 73, 69, 0.6)"
          />
        </View>

        {/* Headquarter address (Owner only) */}
        {role === 'owner' ? (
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
              placeholderTextColor="rgba(64, 73, 69, 0.6)"
            />
          </View>
        ) : null}

        {/* Personal address */}
        <View style={styles.field}>
          <Text style={styles.label}>Personal address</Text>
          <TextInput
            style={[styles.input, styles.multiline]}
            value={personalAddress}
            onChangeText={setPersonalAddress}
            multiline
            placeholder="Your residential / personal address"
            placeholderTextColor="rgba(64, 73, 69, 0.6)"
          />
        </View>

        <Pressable
          onPress={handleSave}
          disabled={saving}
          style={[styles.saveBtn, saving && { opacity: 0.7 }]}
        >
          {saving ? (
            <ActivityIndicator size="small" color={colors.onPrimary} />
          ) : (
            <Text style={styles.saveBtnText}>Save changes</Text>
          )}
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loadingText: { ...typography.bodySm, color: colors.onSurfaceVariant },
  scroll: { flex: 1, backgroundColor: colors.surface },
  container: { padding: 16, gap: 16, paddingBottom: 108 },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: radii.default,
    backgroundColor: colors.errorContainer,
    padding: 12,
  },
  errorBannerText: { ...typography.bodySm, color: colors.onErrorContainer, flex: 1 },
  retryText: { ...typography.labelMd, color: colors.primary },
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
