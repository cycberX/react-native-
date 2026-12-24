import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { colors, radii, shadows, typography } from '../../theme/tokens';

interface ActiveSession {
  jti: string;
  device: string;
  ip: string;
  lastActive: string;
  current: boolean;
}

const INITIAL_SESSIONS: ActiveSession[] = [
  { jti: 'jti_9f81a2', device: 'Expo Mobile (This device)', ip: '103.21.144.8', lastActive: 'Active now', current: true },
  { jti: 'jti_4c10e9', device: 'Chrome on Windows', ip: '103.21.144.12', lastActive: '14 mins ago', current: false },
];

interface OwnerSettingsScreenProps {
  onSignOut: () => void;
}

export function OwnerSettingsScreen({ onSignOut }: OwnerSettingsScreenProps) {
  const [sessions, setSessions] = useState<ActiveSession[]>(INITIAL_SESSIONS);

  const revokeOne = (jti: string) => {
    setSessions((prev) => prev.filter((s) => s.jti !== jti));
  };

  const revokeAll = () => {
    Alert.alert('Revoke all sessions?', 'You will be signed out on all devices.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Revoke all',
        style: 'destructive',
        onPress: onSignOut,
      },
    ]);
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Active JWT sessions</Text>
        <Text style={styles.sectionSub}>
          20-hour revocable sessions from /api/v1/auth/sessions.
        </Text>

        <View style={styles.list}>
          {sessions.map((s) => (
            <View key={s.jti} style={styles.sessionRow}>
              <View style={styles.sessionIcon}>
                <MaterialIcons
                  name={s.current ? 'smartphone' : 'laptop'}
                  size={20}
                  color={colors.primary}
                />
              </View>
              <View style={styles.sessionMeta}>
                <View style={styles.deviceLine}>
                  <Text style={styles.deviceText}>{s.device}</Text>
                  {s.current ? (
                    <View style={styles.currentBadge}>
                      <Text style={styles.currentBadgeText}>Current</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={styles.ipMono}>
                  {s.ip} · {s.lastActive}
                </Text>
              </View>
              {!s.current ? (
                <Pressable onPress={() => revokeOne(s.jti)} hitSlop={8}>
                  <Text style={styles.revokeLink}>Revoke</Text>
                </Pressable>
              ) : null}
            </View>
          ))}
        </View>

        <Pressable onPress={revokeAll} style={styles.dangerOutlineBtn}>
          <MaterialIcons name="phonelink-erase" size={18} color={colors.error} />
          <Text style={styles.dangerOutlineText}>Revoke all sessions</Text>
        </Pressable>
      </View>

      <Pressable onPress={onSignOut} style={styles.logoutBtn}>
        <MaterialIcons name="logout" size={18} color={colors.error} />
        <Text style={styles.logoutText}>Sign out of current session</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.surface },
  container: { padding: 16, gap: 16, paddingBottom: 32 },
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
  deviceText: { ...typography.labelMd, color: colors.onSurface },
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
    minHeight: 46,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logoutText: { ...typography.labelLg, color: colors.error },
});
