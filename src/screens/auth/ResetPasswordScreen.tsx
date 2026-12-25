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

export interface ResetPasswordScreenProps {
  onResetPassword?: (newPassword: string) => Promise<void> | void;
  onGoToLogin?: () => void;
}

export function ResetPasswordScreen({
  onResetPassword,
  onGoToLogin,
}: ResetPasswordScreenProps) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [focusedField, setFocusedField] = useState<'password' | 'confirm' | null>(null);
  const [passwordError, setPasswordError] = useState(false);
  const [confirmError, setConfirmError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUpdated, setIsUpdated] = useState(false);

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
    const okPassword = password.length >= 8;
    const okMatch = okPassword && password === confirmPassword;

    setPasswordError(!okPassword);
    setConfirmError(!okMatch);

    if (!okPassword || !okMatch) {
      return;
    }

    setIsSubmitting(true);
    try {
      if (onResetPassword) {
        await onResetPassword(password);
      } else {
        await new Promise((resolve) => setTimeout(resolve, 400));
      }
      setIsUpdated(true);
      showToast('Password updated');
    } catch {
      showToast('Could not update password. Please try again.', true);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell
      badgeLabel="Step 3 of 3"
      footerLabel="Reset Password"
      toast={toast}
      onDismissToast={() => setToast(null)}
      onBrandPress={onGoToLogin}
    >
      <View style={styles.cardHeader}>
        <View style={styles.iconBox}>
          <MaterialIcons name="vpn-key" size={22} color={colors.primary} />
        </View>
        <Text style={styles.headline}>Reset password</Text>
        <Text style={styles.subtitle}>
          Create a new password for your Socialdine account.
        </Text>
      </View>

      {isUpdated ? (
        <View style={styles.alertSuccess} accessibilityRole="alert">
          <MaterialIcons
            name="check-circle"
            size={18}
            color={colors.onSuccessContainer}
            style={styles.alertIcon}
          />
          <View style={styles.alertContent}>
            <Text style={styles.alertSuccessText}>Password updated!</Text>
            <Pressable
              onPress={onGoToLogin}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="Go to sign in"
            >
              <Text style={styles.alertLink}>Go to sign in →</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      <View style={styles.form}>
        {/* New password */}
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>New password</Text>
          <View
            style={[
              styles.inputWrapper,
              focusedField === 'password' && styles.inputWrapperFocused,
              passwordError && styles.inputWrapperError,
            ]}
          >
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (passwordError) setPasswordError(false);
                if (confirmError) setConfirmError(false);
              }}
              placeholder="Minimum 8 characters"
              placeholderTextColor="rgba(64, 73, 69, 0.65)"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoComplete="new-password"
              autoCorrect={false}
              textContentType="newPassword"
              returnKeyType="next"
              onFocus={() => setFocusedField('password')}
              onBlur={() => setFocusedField(null)}
              accessibilityLabel="New password"
            />
            <Pressable
              onPress={() => setShowPassword((prev) => !prev)}
              style={styles.eyeButton}
              hitSlop={4}
              accessibilityRole="button"
              accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
            >
              <MaterialIcons
                name={showPassword ? 'visibility-off' : 'visibility'}
                size={18}
                color={colors.onSurfaceVariant}
              />
            </Pressable>
          </View>
          {passwordError ? (
            <Text style={styles.errorText} accessibilityRole="alert">
              At least 8 characters required.
            </Text>
          ) : null}
        </View>

        {/* Confirm password */}
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Confirm password</Text>
          <View
            style={[
              styles.inputWrapper,
              focusedField === 'confirm' && styles.inputWrapperFocused,
              confirmError && styles.inputWrapperError,
            ]}
          >
            <TextInput
              style={styles.input}
              value={confirmPassword}
              onChangeText={(text) => {
                setConfirmPassword(text);
                if (confirmError) setConfirmError(false);
              }}
              placeholder="Re-enter password"
              placeholderTextColor="rgba(64, 73, 69, 0.65)"
              secureTextEntry={!showConfirmPassword}
              autoCapitalize="none"
              autoComplete="new-password"
              autoCorrect={false}
              textContentType="newPassword"
              returnKeyType="done"
              onSubmitEditing={handleSubmit}
              onFocus={() => setFocusedField('confirm')}
              onBlur={() => setFocusedField(null)}
              accessibilityLabel="Confirm password"
            />
            <Pressable
              onPress={() => setShowConfirmPassword((prev) => !prev)}
              style={styles.eyeButton}
              hitSlop={4}
              accessibilityRole="button"
              accessibilityLabel={showConfirmPassword ? 'Hide password' : 'Show password'}
            >
              <MaterialIcons
                name={showConfirmPassword ? 'visibility-off' : 'visibility'}
                size={18}
                color={colors.onSurfaceVariant}
              />
            </Pressable>
          </View>
          {confirmError ? (
            <Text style={styles.errorText} accessibilityRole="alert">
              Passwords do not match.
            </Text>
          ) : null}
        </View>

        {/* Submit */}
        <Pressable
          onPress={handleSubmit}
          disabled={isSubmitting}
          style={({ pressed }) => [
            styles.submitButton,
            pressed && !isSubmitting && styles.submitButtonPressed,
            isSubmitting && styles.submitButtonDisabled,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Update password"
          accessibilityState={{ disabled: isSubmitting, busy: isSubmitting }}
        >
          {isSubmitting ? (
            <>
              <ActivityIndicator size="small" color={colors.onPrimary} />
              <Text style={styles.submitButtonText}>Updating...</Text>
            </>
          ) : (
            <Text style={styles.submitButtonText}>Update password</Text>
          )}
        </Pressable>
      </View>

      {onGoToLogin ? (
        <View style={styles.cardFooter}>
          <Pressable
            onPress={onGoToLogin}
            style={styles.backLink}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Back to sign in"
          >
            <MaterialIcons name="arrow-back" size={16} color={colors.primary} />
            <Text style={styles.backLinkText}>Back to sign in</Text>
          </Pressable>
        </View>
      ) : null}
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
    gap: 4,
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
  input: {
    flex: 1,
    ...typography.bodyMd,
    color: colors.onSurface,
    paddingVertical: 10,
    paddingLeft: 14,
    paddingRight: 4,
  },
  eyeButton: {
    width: 36,
    height: 36,
    marginRight: 4,
    borderRadius: radii.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    ...typography.bodySm,
    color: colors.error,
  },
  submitButton: {
    marginTop: 4,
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
