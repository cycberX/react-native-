import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SocialdineLogo } from './SocialdineLogo';
import { colors, radii, shadows, typography } from '../theme/tokens';

export interface ToastState {
  message: string;
  isError?: boolean;
}

interface AuthShellProps {
  badgeLabel: string;
  footerLabel: string;
  toast?: ToastState | null;
  onDismissToast?: () => void;
  onBrandPress?: () => void;
  children: React.ReactNode;
}

export function AuthShell({
  badgeLabel,
  footerLabel,
  toast,
  onDismissToast,
  onBrandPress,
  children,
}: AuthShellProps) {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Mobile Brand Header */}
          <View style={styles.header}>
            <Pressable
              style={styles.brandGroup}
              onPress={onBrandPress}
              disabled={!onBrandPress}
              accessibilityRole={onBrandPress ? 'button' : 'header'}
              accessibilityLabel="Socialdine"
            >
              <SocialdineLogo size={36} />
              <Text style={styles.brandName}>Socialdine</Text>
            </Pressable>

            <View style={styles.statusBadge} accessibilityRole="text">
              <View style={styles.statusDot} />
              <Text style={styles.statusBadgeText}>{badgeLabel}</Text>
            </View>
          </View>

          {/* Main Elevated Card */}
          <View style={styles.main}>
            <View style={styles.card}>{children}</View>
          </View>

          {/* Mobile Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerCopyright}>© 2026 Socialdine</Text>
            <Text style={styles.footerMono}>{footerLabel}</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Bottom Toast */}
      {toast ? (
        <View
          style={[
            styles.toast,
            toast.isError ? styles.toastErrorBorder : styles.toastSuccessBorder,
          ]}
          accessibilityLiveRegion="polite"
        >
          <MaterialIcons
            name={toast.isError ? 'error' : 'check-circle'}
            size={20}
            color={toast.isError ? colors.error : colors.success}
          />
          <Text style={styles.toastMessage}>{toast.message}</Text>
          {onDismissToast ? (
            <Pressable
              onPress={onDismissToast}
              style={styles.toastCloseButton}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Dismiss feedback"
            >
              <MaterialIcons name="close" size={18} color={colors.onSurfaceVariant} />
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 28,
    maxWidth: 448,
    width: '100%',
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingBottom: 16,
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandName: {
    ...typography.titleLg,
    color: colors.onSurface,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceContainerHigh,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: radii.full,
    backgroundColor: colors.primary,
  },
  statusBadgeText: {
    ...typography.labelSm,
    color: colors.onSurface,
  },
  main: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: 16,
  },
  card: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 20,
    ...shadows.card,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 16,
  },
  footerCopyright: {
    ...typography.labelSm,
    color: colors.onSurfaceVariant,
  },
  footerMono: {
    ...typography.monoSm,
    color: colors.onSurfaceVariant,
  },
  toast: {
    position: 'absolute',
    bottom: 20,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: radii.md,
    borderWidth: 1,
    backgroundColor: colors.surfaceContainerLowest,
    paddingHorizontal: 16,
    paddingVertical: 12,
    ...shadows.toast,
  },
  toastSuccessBorder: {
    borderColor: 'rgba(0, 109, 48, 0.25)',
  },
  toastErrorBorder: {
    borderColor: 'rgba(186, 26, 26, 0.25)',
  },
  toastMessage: {
    ...typography.bodySm,
    color: colors.onSurface,
    flex: 1,
  },
  toastCloseButton: {
    padding: 4,
    borderRadius: radii.sm,
  },
});
