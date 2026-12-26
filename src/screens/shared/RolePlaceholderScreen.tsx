import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { ROLE_CONFIGS, UserRole } from '../../config/roleNavigation';
import { colors, radii, shadows, typography } from '../../theme/tokens';

interface RolePlaceholderScreenProps {
  role: UserRole;
  routeLabel: string;
  onSignOut?: () => void;
}

export function RolePlaceholderScreen({
  role,
  routeLabel,
  onSignOut,
}: RolePlaceholderScreenProps) {
  const config = ROLE_CONFIGS[role] ?? ROLE_CONFIGS.billing;

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={[styles.iconBox, { backgroundColor: config.accentBg }]}>
          <MaterialIcons name="construction" size={26} color={config.accentColor} />
        </View>
        <Text style={styles.title}>
          {config.label} · {routeLabel}
        </Text>
        <Text style={styles.subtitle}>
          You are signed in as {config.label}. Access to Owner and Manager workspaces is restricted by role permissions.
        </Text>
        {onSignOut ? (
          <Pressable onPress={onSignOut} style={styles.btn}>
            <MaterialIcons name="logout" size={16} color={colors.onPrimary} />
            <Text style={styles.btnText}>Sign Out</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface,
    padding: 20,
    justifyContent: 'center',
  },
  card: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 24,
    alignItems: 'center',
    gap: 12,
    ...shadows.card,
  },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...typography.titleLg,
    color: colors.onSurface,
    textAlign: 'center',
  },
  subtitle: {
    ...typography.bodySm,
    color: colors.onSurfaceVariant,
    textAlign: 'center',
  },
  btn: {
    marginTop: 6,
    minHeight: 44,
    paddingHorizontal: 18,
    flexDirection: 'row',
    gap: 6,
    borderRadius: radii.default,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    ...typography.labelMd,
    color: colors.onPrimary,
  },
});
