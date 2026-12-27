import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SocialdineLogo } from '../../components/SocialdineLogo';
import { colors, fonts, radii, shadows, spacing } from '../../theme/tokens';

interface MaintenanceScreenProps {
  title?: string;
  message?: string;
  estimatedBackAt?: string;
  onRetry?: () => Promise<void> | void;
}

export function MaintenanceScreen({
  title = 'Under Maintenance',
  message = 'We are performing a quick upgrade to improve reliability and speed. Please check back in a few minutes.',
  estimatedBackAt,
  onRetry,
}: MaintenanceScreenProps) {
  const [checking, setChecking] = useState(false);

  const handleCheck = async () => {
    if (!onRetry || checking) return;
    setChecking(true);
    try {
      await onRetry();
    } finally {
      setChecking(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.logoWrap}>
          <SocialdineLogo size={36} />
          <Text style={styles.brandText}>Socialdine</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.iconCircle}>
            <View style={styles.iconInner}>
              <MaterialIcons name="engineering" size={34} color={colors.secondary} />
            </View>
          </View>

          <View style={styles.statusPill}>
            <View style={styles.statusDot} />
            <Text style={styles.statusPillText}>SCHEDULED MAINTENANCE</Text>
          </View>

          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>

          {estimatedBackAt ? (
            <View style={styles.etaBox}>
              <MaterialIcons name="schedule" size={16} color={colors.secondary} />
              <Text style={styles.etaText}>Estimated return: {estimatedBackAt}</Text>
            </View>
          ) : null}

          <View style={styles.assuranceBox}>
            <MaterialIcons name="verified-user" size={18} color={colors.primary} />
            <Text style={styles.assuranceText}>
              All hotel records, bills, and live orders are safely preserved during this window.
            </Text>
          </View>

          {onRetry ? (
            <Pressable
              disabled={checking}
              onPress={() => void handleCheck()}
              style={({ pressed }) => [styles.retryBtn, (pressed || checking) && styles.pressed]}
            >
              {checking ? (
                <ActivityIndicator size="small" color={colors.onPrimary} />
              ) : (
                <>
                  <MaterialIcons name="refresh" size={20} color={colors.onPrimary} />
                  <Text style={styles.retryBtnText}>Check Server Status</Text>
                </>
              )}
            </Pressable>
          ) : null}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  container: {
    flex: 1,
    paddingHorizontal: spacing.pageMargin,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 24,
  },
  logoWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandText: {
    fontFamily: fonts.headline,
    fontSize: 22,
    color: colors.primary,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 24,
    alignItems: 'center',
    gap: 14,
    ...shadows.overlay,
  },
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#FFF3EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  iconInner: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.warningContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.warningContainer,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.full,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.secondary,
  },
  statusPillText: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 0.6,
    color: colors.onWarningContainer,
  },
  title: {
    fontFamily: fonts.headline,
    fontSize: 24,
    color: colors.onSurface,
    textAlign: 'center',
  },
  message: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 21,
    color: colors.onSurfaceVariant,
    textAlign: 'center',
  },
  etaBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surfaceContainerLow,
    borderRadius: radii.default,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  etaText: {
    fontFamily: fonts.monoMedium,
    fontSize: 12,
    color: colors.secondary,
  },
  assuranceBox: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surfaceVariant,
    borderRadius: radii.md,
    padding: 12,
  },
  assuranceText: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
    color: colors.primary,
  },
  retryBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    borderRadius: radii.default,
    paddingVertical: 14,
    marginTop: 4,
  },
  retryBtnText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 15,
    color: colors.onPrimary,
  },
  pressed: {
    opacity: 0.85,
  },
});
