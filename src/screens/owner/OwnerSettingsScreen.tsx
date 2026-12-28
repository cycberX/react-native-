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
import { HotelSettingsCard } from '../../components/HotelSettingsCard';
import { SessionListSkeleton } from '../../components/SkeletonLoader';
import { useAuth } from '../../context/AuthContext';
import { colors, radii, shadows, typography } from '../../theme/tokens';

interface SessionItem {
  jti: string;
  device: string;
  ip: string;
  meta: string;
  current: boolean;
}

interface OwnerSettingsScreenProps {
  onSignOut: () => void;
  hotelId?: string;
}

export function OwnerSettingsScreen({ onSignOut, hotelId }: OwnerSettingsScreenProps) {
  const { user } = useAuth();
  const effectiveHotelId = hotelId || user?.hotelId || user?.hotels?.[0]?.id;

  // Sessions state
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [revokingJti, setRevokingJti] = useState<string | null>(null);

  // Change password state (POST /api/v1/auth/reset-password with email + currentPassword + newPassword)
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [changingPw, setChangingPw] = useState(false);

  const fetchSessions = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoadingSessions(true);
      setSessionError(null);
      try {
        const res = await apiRegistry.auth.sessions();
        const rawList = Array.isArray(res.data) ? res.data : [];
        const mapped: SessionItem[] = rawList.map((raw, idx) => {
          const jti = String(raw.jti ?? raw.id ?? `session_${idx}`);
          const userAgent =
            typeof raw.userAgent === 'string' && raw.userAgent.trim()
              ? raw.userAgent.trim()
              : typeof raw.device === 'string' && raw.device.trim()
              ? raw.device.trim()
              : 'Active session';
          const ip =
            typeof raw.ip === 'string'
              ? raw.ip
              : typeof raw.ipAddress === 'string'
              ? raw.ipAddress
              : 'Unknown IP';
          const created =
            typeof raw.createdAt === 'string'
              ? new Date(raw.createdAt).toLocaleString()
              : '';
          const expires =
            typeof raw.expiresAt === 'string'
              ? `Exp ${new Date(raw.expiresAt).toLocaleTimeString()}`
              : '';
          const isCurrent = Boolean(
            raw.current === true ||
              raw.isCurrent === true ||
              (user?.jti && jti === user.jti)
          );
          return {
            jti,
            device: userAgent,
            ip,
            meta: [created, expires].filter(Boolean).join(' · ') || 'Active JWT',
            current: isCurrent,
          };
        });
        setSessions(mapped);
      } catch (err) {
        setSessionError(getApiErrorMessage(err, 'Failed to load active sessions.'));
      } finally {
        setLoadingSessions(false);
        setRefreshing(false);
      }
    },
    [user?.jti]
  );

  useEffect(() => {
    void fetchSessions(false);
  }, [fetchSessions]);

  const handleRevokeOne = async (jti: string) => {
    setRevokingJti(jti);
    try {
      await apiRegistry.auth.revokeSession(jti);
      setSessions((prev) => prev.filter((s) => s.jti !== jti));
      Alert.alert('Session revoked', 'The selected device session was revoked.');
    } catch (err) {
      Alert.alert('Error', getApiErrorMessage(err, 'Could not revoke session.'));
    } finally {
      setRevokingJti(null);
    }
  };

  const handleRevokeAll = () => {
    Alert.alert('Revoke all sessions?', 'You will be signed out on all devices.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Revoke all',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiRegistry.auth.revokeAllSessions();
          } catch {
            // proceed with local sign out
          } finally {
            onSignOut();
          }
        },
      },
    ]);
  };

  const handleChangePassword = async () => {
    if (!currentPassword) {
      Alert.alert('Required', 'Enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      Alert.alert('Invalid password', 'New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Mismatch', 'New password and confirm password do not match.');
      return;
    }
    if (!user?.email) {
      Alert.alert('Error', 'Missing account email.');
      return;
    }

    setChangingPw(true);
    try {
      const res = await apiRegistry.auth.resetPassword({
        email: user.email,
        currentPassword,
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      Alert.alert('Password updated', res.message || 'Your password has been changed.');
    } catch (err) {
      Alert.alert(
        'Password update failed',
        getApiErrorMessage(err, 'Check your current password and try again.')
      );
    } finally {
      setChangingPw(false);
    }
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void fetchSessions(true)}
          colors={[colors.primary]}
          tintColor={colors.primary}
        />
      }
    >
      {/* Hotel Discount & GST Settings (visible to all roles; editable by owner, manager, billing) */}
      <HotelSettingsCard hotelId={effectiveHotelId} role={user?.role} />

      {/* Account Summary */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Account</Text>
        <View style={styles.accountRow}>
          <MaterialIcons name="verified-user" size={20} color={colors.primary} />
          <View style={styles.accountMeta}>
            <Text style={styles.accountName}>{user?.name || '—'}</Text>
            <Text style={styles.accountEmail}>{user?.email || '—'}</Text>
          </View>
          <View style={styles.roleBadge}>
            <Text style={styles.roleBadgeText}>{(user?.role || 'owner').toUpperCase()}</Text>
          </View>
        </View>
      </View>

      {/* Change Password Card */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Change password</Text>
        <Text style={styles.sectionSub}>
          Update your password using your current password.
        </Text>

        <View style={styles.field}>
          <Text style={styles.label}>Current password</Text>
          <View style={styles.passwordWrap}>
            <TextInput
              style={styles.passwordInput}
              value={currentPassword}
              onChangeText={setCurrentPassword}
              placeholder="Enter current password"
              placeholderTextColor="rgba(64, 73, 69, 0.6)"
              secureTextEntry={!showCurrent}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Pressable onPress={() => setShowCurrent((p) => !p)} style={styles.eyeBtn} hitSlop={6}>
              <MaterialIcons
                name={showCurrent ? 'visibility-off' : 'visibility'}
                size={18}
                color={colors.onSurfaceVariant}
              />
            </Pressable>
          </View>
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>New password</Text>
          <View style={styles.passwordWrap}>
            <TextInput
              style={styles.passwordInput}
              value={newPassword}
              onChangeText={setNewPassword}
              placeholder="Minimum 8 characters"
              placeholderTextColor="rgba(64, 73, 69, 0.6)"
              secureTextEntry={!showNew}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Pressable onPress={() => setShowNew((p) => !p)} style={styles.eyeBtn} hitSlop={6}>
              <MaterialIcons
                name={showNew ? 'visibility-off' : 'visibility'}
                size={18}
                color={colors.onSurfaceVariant}
              />
            </Pressable>
          </View>
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Confirm new password</Text>
          <TextInput
            style={styles.input}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="Re-enter new password"
            placeholderTextColor="rgba(64, 73, 69, 0.6)"
            secureTextEntry={!showNew}
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>

        <Pressable
          onPress={handleChangePassword}
          disabled={changingPw}
          style={[styles.primaryBtn, changingPw && { opacity: 0.7 }]}
        >
          {changingPw ? (
            <ActivityIndicator size="small" color={colors.onPrimary} />
          ) : (
            <Text style={styles.primaryBtnText}>Update password</Text>
          )}
        </Pressable>
      </View>

      {/* Active JWT Sessions */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Active JWT sessions</Text>
        <Text style={styles.sectionSub}>
          Live 20-hour revocable sessions linked to your account.
        </Text>

        {loadingSessions ? (
          <SessionListSkeleton count={2} />
        ) : sessionError ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{sessionError}</Text>
            <Pressable onPress={() => void fetchSessions(false)} hitSlop={6}>
              <Text style={styles.retryText}>Retry</Text>
            </Pressable>
          </View>
        ) : sessions.length === 0 ? (
          <Text style={styles.sectionSub}>No active sessions found.</Text>
        ) : (
          <View style={styles.list}>
            {sessions.map((s) => (
              <View key={s.jti} style={styles.sessionRow}>
                <View style={styles.sessionIcon}>
                  <MaterialIcons
                    name={s.current ? 'smartphone' : 'devices'}
                    size={20}
                    color={colors.primary}
                  />
                </View>
                <View style={styles.sessionMeta}>
                  <View style={styles.deviceLine}>
                    <Text style={styles.deviceText} numberOfLines={1}>
                      {s.device}
                    </Text>
                    {s.current ? (
                      <View style={styles.currentBadge}>
                        <Text style={styles.currentBadgeText}>Current</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={styles.ipMono}>
                    {s.ip} · {s.meta}
                  </Text>
                </View>
                {!s.current ? (
                  <Pressable
                    onPress={() => void handleRevokeOne(s.jti)}
                    disabled={revokingJti === s.jti}
                    hitSlop={8}
                  >
                    <Text style={styles.revokeLink}>
                      {revokingJti === s.jti ? '...' : 'Revoke'}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            ))}
          </View>
        )}

        <Pressable onPress={handleRevokeAll} style={styles.dangerOutlineBtn}>
          <MaterialIcons name="phonelink-erase" size={18} color={colors.error} />
          <Text style={styles.dangerOutlineText}>Revoke all sessions</Text>
        </Pressable>
      </View>

      {/* Sign Out Button */}
      <Pressable onPress={onSignOut} style={styles.logoutBtn}>
        <MaterialIcons name="logout" size={18} color={colors.error} />
        <Text style={styles.logoutText}>Sign out</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.surface },
  container: { padding: 16, gap: 16, paddingBottom: 108 },
  card: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 16,
    gap: 12,
    ...shadows.card,
  },
  sectionTitle: { ...typography.titleMd, color: colors.onSurface },
  sectionSub: { ...typography.bodySm, color: colors.onSurfaceVariant },
  accountRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  accountMeta: { flex: 1, gap: 2 },
  accountName: { ...typography.titleSm, color: colors.onSurface },
  accountEmail: { ...typography.monoSm, color: colors.onSurfaceVariant },
  roleBadge: {
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceVariant,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  roleBadgeText: { ...typography.monoSm, fontSize: 10, color: colors.primary },
  field: { gap: 5 },
  label: { ...typography.labelMd, color: colors.onSurface },
  input: {
    minHeight: 42,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    paddingHorizontal: 12,
    ...typography.bodyMd,
    color: colors.onSurface,
  },
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 42,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 12,
    ...typography.bodyMd,
    color: colors.onSurface,
  },
  eyeBtn: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  primaryBtn: {
    marginTop: 2,
    minHeight: 46,
    borderRadius: radii.default,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { ...typography.labelLg, color: colors.onPrimary },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    borderRadius: radii.default,
    backgroundColor: colors.errorContainer,
    padding: 10,
  },
  errorText: { ...typography.bodySm, color: colors.onErrorContainer, flex: 1 },
  retryText: { ...typography.labelMd, color: colors.primary },
  list: { gap: 10 },
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: radii.default,
    backgroundColor: colors.surfaceContainerLow,
    padding: 12,
  },
  sessionIcon: {
    width: 36,
    height: 36,
    borderRadius: radii.default,
    backgroundColor: colors.surfaceContainerLowest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sessionMeta: { flex: 1, gap: 2 },
  deviceLine: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  deviceText: { ...typography.labelMd, color: colors.onSurface, flexShrink: 1 },
  currentBadge: {
    borderRadius: radii.sm,
    backgroundColor: colors.successContainer,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  currentBadgeText: { ...typography.labelSm, fontSize: 10, color: colors.onSuccessContainer },
  ipMono: { ...typography.monoSm, color: colors.onSurfaceVariant },
  revokeLink: { ...typography.labelSm, color: colors.error },
  dangerOutlineBtn: {
    marginTop: 4,
    minHeight: 44,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: 'rgba(186, 26, 26, 0.35)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  dangerOutlineText: { ...typography.labelMd, color: colors.error },
  logoutBtn: {
    minHeight: 48,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: 'rgba(186, 26, 26, 0.35)',
    backgroundColor: colors.errorContainer,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logoutText: { ...typography.labelLg, color: colors.onErrorContainer },
});
