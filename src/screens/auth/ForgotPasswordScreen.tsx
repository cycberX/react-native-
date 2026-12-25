import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { getApiErrorMessage } from '../../api';
import { AuthShell, ToastState } from '../../components/AuthShell';
import { colors, radii, shadows, spacing, typography } from '../../theme/tokens';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface ForgotPasswordScreenProps {
  initialEmail?: string;
  onSendCode?: (email: string) => Promise<void> | void;
  onContinueToOtp?: (email: string) => void;
  onBackToLogin?: () => void;
}

export function ForgotPasswordScreen({
  initialEmail = '',
  onSendCode,
  onContinueToOtp,
  onBackToLogin,
}: ForgotPasswordScreenProps) {
  const [email, setEmail] = useState(initialEmail);
  const [focused, setFocused] = useState(false);
  const [error, setError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sentToEmail, setSentToEmail] = useState<string | null>(null);

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  const showToast = (message: string, isError = false) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ message, isError });
    toastTimer.current = setTimeout(() => setToast(null), 4000);
  };

  const handleSubmit = async () => {
    const trimmedEmail = email.trim();
    const ok = EMAIL_REGEX.test(trimmedEmail);
    setError(!ok);
    if (!ok) return;

    setIsSubmitting(true);
    try {
      if (onSendCode) {
        await onSendCode(trimmedEmail);
      } else {
        await new Promise((resolve) => setTimeout(resolve, 400));
      }
      setSentToEmail(trimmedEmail);
      showToast(`Code sent to ${trimmedEmail}`);
    } catch {
      showToast('Could not send verification code. Please try again.', true);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell
      badgeLabel="Step 1 of 3"
      footerLabel="Account Recovery"
      toast={toast}
      onDismissToast={() => setToast(null)}
      onBrandPress={onBackToLogin}
    >
      <View style={styles.cardHeader}>
        <View style={styles.iconBox}>
          <MaterialIcons name="lock-reset" size={22} color={colors.primary} />
        </View>
        <Text style={styles.headline}>Forgot password?</Text>
        <Text style={styles.subtitle}>
          Enter your work email and we&apos;ll send a 6-digit verification code.
        </Text>
      </View>

      {sentToEmail ? (
        <View style={styles.alertSuccess} accessibilityRole="alert">
          <MaterialIcons
            name="check-circle"
            size={18}
            color={colors.onSuccessContainer}
            style={styles.alertIcon}
          />
          <View style={styles.alertContent}>
            <Text style={styles.alertSuccessText}>
              6-digit code sent to {sentToEmail}.
            </Text>
            <Pressable
              onPress={() => onContinueToOtp?.(sentToEmail)}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="Continue to OTP"
            >
              <Text style={styles.alertLink}>Continue to OTP →</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      <View style={styles.form}>
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Work email</Text>
          <View
            style={[
              styles.inputWrapper,
              focused && styles.inputWrapperFocused,
              error && styles.inputWrapperError,
            ]}
          >
            <MaterialIcons
              name="mail-outline"
              size={18}
              color={focused ? colors.primary : colors.onSurfaceVariant}
              style={styles.leadingIcon}
            />
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (error) setError(false);
              }}
              placeholder="you@hotelgroup.com"
              placeholderTextColor="rgba(64, 73, 69, 0.65)"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
              textContentType="emailAddress"
              returnKeyType="send"
              onSubmitEditing={handleSubmit}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              accessibilityLabel="Work email"
            />
          </View>
          {error ? (
            <Text style={styles.errorText} accessibilityRole="alert">
              Enter a valid email address.
            </Text>
          ) : null}
        </View>

        <Pressable
          onPress={handleSubmit}
          disabled={isSubmitting}
          style={({ pressed }) => [
            styles.submitButton,
            pressed && !isSubmitting && styles.submitButtonPressed,
            isSubmitting && styles.submitButtonDisabled,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Send verification code"
          accessibilityState={{ disabled: isSubmitting, busy: isSubmitting }}
        >
          {isSubmitting ? (
            <>
              <ActivityIndicator size="small" color={colors.onPrimary} />
              <Text style={styles.submitButtonText}>Sending code...</Text>
            </>
          ) : (
            <Text style={styles.submitButtonText}>Send verification code</Text>
          )}
        </Pressable>
      </View>

      <View style={styles.cardFooter}>
        <Pressable
          onPress={onBackToLogin}
          style={styles.backLink}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Back to sign in"
        >
          <MaterialIcons name="arrow-back" size={16} color={colors.primary} />
          <Text style={styles.backLinkText}>Back to sign in</Text>
        </Pressable>
      </View>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  cardHeader: {
    marginBottom: 20,
    gap: 6,
  },
  iconBox: {
    width: 40,
    height: 40,
    marginBottom: 4,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headline: {
    ...typography.headlineLgMobile,
    color: colors.onSurface,
  },
  subtitle: {
    ...typography.bodySm,
    color: colors.onSurfaceVariant,
  },
  alertSuccess: {
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(0, 109, 48, 0.25)',
    backgroundColor: colors.successContainer,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  alertIcon: {
    marginTop: 1,
  },
  alertContent: {
    flex: 1,
    gap: 6,
  },
  alertSuccessText: {
    ...typography.bodySm,
    color: colors.onSuccessContainer,
  },
  alertLink: {
    ...typography.labelSm,
    color: colors.onSuccessContainer,
    textDecorationLine: 'underline',
  },
  form: {
    gap: 16,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    ...typography.labelMd,
    color: colors.onSurface,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
  },
  inputWrapperFocused: {
    borderColor: colors.primary,
    borderWidth: 1.5,
  },
  inputWrapperError: {
    borderColor: colors.error,
  },
  leadingIcon: {
    marginLeft: 12,
    marginRight: 8,
  },
  input: {
    flex: 1,
    ...typography.bodyMd,
    color: colors.onSurface,
    paddingVertical: 10,
    paddingRight: 14,
  },
  errorText: {
    ...typography.bodySm,
    color: colors.error,
  },
  submitButton: {
    minHeight: 48,
    borderRadius: radii.default,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: spacing.gutterLg,
    paddingVertical: 12,
    ...shadows.card,
  },
  submitButtonPressed: {
    backgroundColor: colors.primaryContainer,
  },
  submitButtonDisabled: {
    opacity: 0.65,
  },
  submitButtonText: {
    ...typography.labelLg,
    color: colors.onPrimary,
  },
  cardFooter: {
    marginTop: 20,
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
    paddingTop: 16,
    alignItems: 'center',
  },
  backLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  backLinkText: {
    ...typography.labelMd,
    color: colors.primary,
  },
});
