import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SocialdineLogo } from '../../components/SocialdineLogo';
import { colors, fonts, radii, shadows, spacing } from '../../theme/tokens';

interface NetworkErrorScreenProps {
  title?: string;
  message?: string;
  onRetry: () => Promise<void> | void;
}

export function NetworkErrorScreen({
  title = 'Connection Problem',
  message = 'Unable to reach Socialdine servers. Check your Wi-Fi or mobile data and try again.',
  onRetry,
}: NetworkErrorScreenProps) {
  const [retrying, setRetrying] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.07,
          duration: 950,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 950,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  const handleRetry = async () => {
    if (retrying) return;
    setRetrying(true);
    setAttempts((prev) => prev + 1);
    try {
      await onRetry();
    } finally {
      setRetrying(false);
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
          <Animated.View style={[styles.iconCircle, { transform: [{ scale: pulse }] }]}>
            <View style={styles.iconInner}>
              <MaterialIcons name="wifi-off" size={34} color={colors.error} />
            </View>
          </Animated.View>

          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>

          <View style={styles.tipsBox}>
            <View style={styles.tipRow}>
              <MaterialIcons name="check-circle-outline" size={16} color={colors.primary} />
              <Text style={styles.tipText}>Make sure Wi-Fi or mobile data is turned on</Text>
            </View>
            <View style={styles.tipRow}>
              <MaterialIcons name="check-circle-outline" size={16} color={colors.primary} />
              <Text style={styles.tipText}>Disable VPN or switch networks if unstable</Text>
            </View>
            <View style={styles.tipRow}>
              <MaterialIcons name="check-circle-outline" size={16} color={colors.primary} />
              <Text style={styles.tipText}>Active orders sync automatically once online</Text>
            </View>
          </View>

          <Pressable
            disabled={retrying}
            onPress={() => void handleRetry()}
            style={({ pressed }) => [styles.retryBtn, (pressed || retrying) && styles.pressed]}
          >
            {retrying ? (
              <ActivityIndicator size="small" color={colors.onPrimary} />
            ) : (
              <>
                <MaterialIcons name="refresh" size={20} color={colors.onPrimary} />
                <Text style={styles.retryBtnText}>Try Again</Text>
              </>
            )}
          </Pressable>

          {attempts > 0 ? (
            <Text style={styles.attemptText}>
              Last checked just now · {attempts} attempt{attempts === 1 ? '' : 's'}
            </Text>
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
    backgroundColor: '#FFF0EE',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  iconInner: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.errorContainer,
    alignItems: 'center',
    justifyContent: 'center',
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
  tipsBox: {
    width: '100%',
    backgroundColor: colors.surfaceContainerLow,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 14,
    gap: 9,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tipText: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.onSurface,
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
  attemptText: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: colors.outline,
  },
  pressed: {
    opacity: 0.85,
  },
});
