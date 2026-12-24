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

import { AuthShell, ToastState } from '../../components/AuthShell';
import { colors, radii, shadows, spacing, typography } from '../../theme/tokens';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface LoginScreenProps {
  onSignIn?: (credentials: {
    email: string;
    password: string;
    rememberMe: boolean;
  }) => Promise<void> | void;
  onNavigateToForgotPassword?: (email?: string) => void;
  onNavigateToSignup?: () => void;
}

export function LoginScreen({
  onSignIn,
  onNavigateToForgotPassword,
  onNavigateToSignup,
}: LoginScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [emailError, setEmailError] = useState(false);
  const [passwordError, setPasswordError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
    toastTimer.current = setTimeout(() => setToast(null), 3800);
  };

  const handleSubmit = async () => {
    const trimmedEmail = email.trim();
    const okEmail = EMAIL_REGEX.test(trimmedEmail);
    const okPassword = password.length >= 8;

    setEmailError(!okEmail);
    setPasswordError(!okPassword);

    if (!okEmail || !okPassword) {
      return;
    }

    setIsSubmitting(true);
    try {
      if (onSignIn) {
        await onSignIn({
          email: trimmedEmail,
          password,
          rememberMe: keepSignedIn,
        });
      } else {
        await new Promise((resolve) => setTimeout(resolve, 450));
      }
      showToast(`Signed in as ${trimmedEmail}`);
    } catch {
      showToast('Unable to sign in. Check your credentials and try again.', true);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell
      badgeLabel="Hotel Portal"
      footerLabel="Multi-Property"
      toast={toast}
      onDismissToast={() => setToast(null)}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.headline}>Sign in</Text>
        <Text style={styles.subtitle}>
          Enter your work email and password to access your hotel workspace.
        </Text>
      </View>

      <View style={styles.form}>
        {/* Work email field */}
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Work email</Text>
          <View
            style={[
              styles.inputWrapper,
              emailFocused && styles.inputWrapperFocused,
              emailError && styles.inputWrapperError,
            ]}
          >
            <MaterialIcons
              name="mail-outline"
              size={18}
              color={emailFocused ? colors.primary : colors.onSurfaceVariant}
              style={styles.leadingIcon}
            />
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (emailError) setEmailError(false);
              }}
              placeholder="you@hotelgroup.com"
              placeholderTextColor="rgba(64, 73, 69, 0.65)"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
              textContentType="emailAddress"
              returnKeyType="next"
              onFocus={() => setEmailFocused(true)}
              onBlur={() => setEmailFocused(false)}
              accessibilityLabel="Work email"
            />
          </View>
          {emailError ? (
            <Text style={styles.errorText} accessibilityRole="alert">
              Enter a valid email address.
            </Text>
          ) : null}
        </View>

        {/* Password field */}
        <View style={styles.fieldGroup}>
          <View style={styles.labelRow}>
            <Text style={styles.label}>Password</Text>
            <Pressable
              onPress={() => onNavigateToForgotPassword?.(email.trim())}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Forgot password"
            >
              <Text style={styles.forgotLink}>Forgot password?</Text>
            </Pressable>
          </View>
          <View
            style={[
              styles.inputWrapper,
              passwordFocused && styles.inputWrapperFocused,
              passwordError && styles.inputWrapperError,
            ]}
          >
            <TextInput
              style={[styles.input, styles.passwordInput]}
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (passwordError) setPasswordError(false);
              }}
              placeholder="Enter password"
              placeholderTextColor="rgba(64, 73, 69, 0.65)"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoComplete="current-password"
              autoCorrect={false}
              textContentType="password"
              returnKeyType="done"
              onSubmitEditing={handleSubmit}
              onFocus={() => setPasswordFocused(true)}
              onBlur={() => setPasswordFocused(false)}
              accessibilityLabel="Password"
            />
            <Pressable
              onPress={() => setShowPassword((prev) => !prev)}
              style={styles.eyeButton}
              hitSlop={4}
              accessibilityRole="button"
              accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
              accessibilityState={{ selected: showPassword }}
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
              Password must be at least 8 characters.
            </Text>
          ) : null}
        </View>

        {/* Keep me signed in checkbox */}
        <Pressable
          onPress={() => setKeepSignedIn((prev) => !prev)}
          style={styles.checkboxRow}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: keepSignedIn }}
        >
          <View
            style={[
              styles.checkboxBox,
              keepSignedIn && styles.checkboxBoxChecked,
            ]}
          >
            {keepSignedIn ? (
              <MaterialIcons name="check" size={13} color={colors.onPrimary} />
            ) : null}
          </View>
          <Text style={styles.checkboxLabel}>Keep me signed in</Text>
        </Pressable>

        {/* Primary Submit Button */}
        <Pressable
          onPress={handleSubmit}
          disabled={isSubmitting}
          style={({ pressed }) => [
            styles.submitButton,
            pressed && !isSubmitting && styles.submitButtonPressed,
            isSubmitting && styles.submitButtonDisabled,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Sign in"
          accessibilityState={{ disabled: isSubmitting, busy: isSubmitting }}
        >
          {isSubmitting ? (
            <>
              <ActivityIndicator size="small" color={colors.onPrimary} />
              <Text style={styles.submitButtonText}>Signing in...</Text>
            </>
          ) : (
            <>
              <Text style={styles.submitButtonText}>Sign in</Text>
              <MaterialIcons
                name="arrow-forward"
                size={18}
                color={colors.onPrimary}
              />
            </>
          )}
        </Pressable>
      </View>

      {/* Card Footer */}
      <View style={styles.cardFooter}>
        <Text style={styles.cardFooterText}>
          New property?{' '}
          <Text style={styles.registerLink} onPress={onNavigateToSignup}>
            Register your hotel
          </Text>
        </Text>
      </View>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  cardHeader: {
    marginBottom: 20,
    gap: 4,
  },
  headline: {
    ...typography.headlineLgMobile,
    color: colors.onSurface,
  },
  subtitle: {
    ...typography.bodySm,
    color: colors.onSurfaceVariant,
  },
  form: {
    gap: 16,
  },
  fieldGroup: {
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    ...typography.labelMd,
    color: colors.onSurface,
  },
  forgotLink: {
    ...typography.labelSm,
    color: colors.primary,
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
  passwordInput: {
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
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 2,
    alignSelf: 'flex-start',
  },
  checkboxBox: {
    width: 16,
    height: 16,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.outline,
    backgroundColor: colors.surfaceContainerLowest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxBoxChecked: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  checkboxLabel: {
    ...typography.bodySm,
    color: colors.onSurface,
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
  cardFooterText: {
    ...typography.bodySm,
    color: colors.onSurfaceVariant,
  },
  registerLink: {
    ...typography.labelLg,
    color: colors.primary,
  },
});
