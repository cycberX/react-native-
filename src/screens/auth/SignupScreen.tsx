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

export interface SignupScreenProps {
  onSignup?: (data: {
    ownerName: string;
    email: string;
    password: string;
    gstNumber?: string;
  }) => Promise<void> | void;
  onNavigateToLogin?: () => void;
}

export function SignupScreen({ onSignup, onNavigateToLogin }: SignupScreenProps) {
  const [ownerName, setOwnerName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [gstNumber, setGstNumber] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [ownerNameError, setOwnerNameError] = useState(false);
  const [emailError, setEmailError] = useState(false);
  const [passwordError, setPasswordError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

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
    const trimmedName = ownerName.trim();
    const trimmedEmail = email.trim();
    const trimmedGst = gstNumber.trim().toUpperCase();

    const okName = trimmedName.length >= 2;
    const okEmail = EMAIL_REGEX.test(trimmedEmail);
    const okPassword = password.length >= 8;

    setOwnerNameError(!okName);
    setEmailError(!okEmail);
    setPasswordError(!okPassword);

    if (!okName || !okEmail || !okPassword) {
      return;
    }

    setIsSubmitting(true);
    try {
      if (onSignup) {
        await onSignup({
          ownerName: trimmedName,
          email: trimmedEmail,
          password,
          gstNumber: trimmedGst || undefined,
        });
      } else {
        await new Promise((resolve) => setTimeout(resolve, 450));
      }
      setSuccessMessage(`Account created for ${trimmedName}. Details sent to ${trimmedEmail}.`);
      showToast('Account registered');
    } catch {
      showToast('Unable to create account. Please try again.', true);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell
      badgeLabel="Hotel Signup"
      footerLabel="Property Onboarding"
      toast={toast}
      onDismissToast={() => setToast(null)}
      onBrandPress={onNavigateToLogin}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.headline}>Register your hotel</Text>
        <Text style={styles.subtitle}>
          Create your owner account to get started with Socialdine.
        </Text>
      </View>

      {successMessage ? (
        <View style={styles.alertSuccess} accessibilityRole="alert">
          <MaterialIcons
            name="check-circle"
            size={18}
            color={colors.onSuccessContainer}
            style={styles.alertIcon}
          />
          <View style={styles.alertContent}>
            <Text style={styles.alertSuccessText}>{successMessage}</Text>
            {onNavigateToLogin ? (
              <Pressable
                onPress={onNavigateToLogin}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel="Go to sign in"
              >
                <Text style={styles.alertLink}>Go to sign in →</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : null}

      <View style={styles.form}>
        {/* Owner name */}
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Owner name</Text>
          <View
            style={[
              styles.inputWrapper,
              focusedField === 'name' && styles.inputWrapperFocused,
              ownerNameError && styles.inputWrapperError,
            ]}
          >
            <MaterialIcons
              name="person-outline"
              size={18}
              color={focusedField === 'name' ? colors.primary : colors.onSurfaceVariant}
              style={styles.leadingIcon}
            />
            <TextInput
              style={styles.input}
              value={ownerName}
              onChangeText={(text) => {
                setOwnerName(text);
                if (ownerNameError) setOwnerNameError(false);
              }}
              placeholder="e.g. Elena Rostova"
              placeholderTextColor="rgba(64, 73, 69, 0.65)"
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
              returnKeyType="next"
              onFocus={() => setFocusedField('name')}
              onBlur={() => setFocusedField(null)}
              accessibilityLabel="Owner name"
            />
          </View>
          {ownerNameError ? (
            <Text style={styles.errorText} accessibilityRole="alert">
              Enter owner name.
            </Text>
          ) : null}
        </View>

        {/* Email */}
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Email</Text>
          <View
            style={[
              styles.inputWrapper,
              focusedField === 'email' && styles.inputWrapperFocused,
              emailError && styles.inputWrapperError,
            ]}
          >
            <MaterialIcons
              name="mail-outline"
              size={18}
              color={focusedField === 'email' ? colors.primary : colors.onSurfaceVariant}
              style={styles.leadingIcon}
            />
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (emailError) setEmailError(false);
              }}
              placeholder="owner@hotel.com"
              placeholderTextColor="rgba(64, 73, 69, 0.65)"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
              textContentType="emailAddress"
              returnKeyType="next"
              onFocus={() => setFocusedField('email')}
              onBlur={() => setFocusedField(null)}
              accessibilityLabel="Email"
            />
          </View>
          {emailError ? (
            <Text style={styles.errorText} accessibilityRole="alert">
              Enter a valid email address.
            </Text>
          ) : null}
        </View>

        {/* Password */}
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Password</Text>
          <View
            style={[
              styles.inputWrapper,
              focusedField === 'password' && styles.inputWrapperFocused,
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
              accessibilityLabel="Password"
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
              Password must be at least 8 characters.
            </Text>
          ) : null}
        </View>

        {/* GST no (Optional) */}
        <View style={styles.fieldGroup}>
          <View style={styles.labelRow}>
            <Text style={styles.label}>GST no</Text>
            <Text style={styles.optionalTag}>Optional</Text>
          </View>
          <View
            style={[
              styles.inputWrapper,
              focusedField === 'gst' && styles.inputWrapperFocused,
            ]}
          >
            <MaterialIcons
              name="receipt-long"
              size={18}
              color={focusedField === 'gst' ? colors.primary : colors.onSurfaceVariant}
              style={styles.leadingIcon}
            />
            <TextInput
              style={[styles.input, styles.monoInput]}
              value={gstNumber}
              onChangeText={(text) => setGstNumber(text.toUpperCase())}
              placeholder="e.g. 22AAAAA0000A1Z5"
              placeholderTextColor="rgba(64, 73, 69, 0.65)"
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={15}
              returnKeyType="done"
              onSubmitEditing={handleSubmit}
              onFocus={() => setFocusedField('gst')}
              onBlur={() => setFocusedField(null)}
              accessibilityLabel="GST number (optional)"
            />
          </View>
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
          accessibilityLabel="Register hotel"
          accessibilityState={{ disabled: isSubmitting, busy: isSubmitting }}
        >
          {isSubmitting ? (
            <>
              <ActivityIndicator size="small" color={colors.onPrimary} />
              <Text style={styles.submitButtonText}>Creating account...</Text>
            </>
          ) : (
            <Text style={styles.submitButtonText}>Register hotel</Text>
          )}
        </Pressable>
      </View>

      {/* Card Footer */}
      <View style={styles.cardFooter}>
        <Text style={styles.cardFooterText}>
          Already registered?{' '}
          <Text style={styles.linkText} onPress={onNavigateToLogin}>
            Sign in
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
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    ...typography.labelMd,
    color: colors.onSurface,
  },
  optionalTag: {
    ...typography.labelSm,
    color: colors.onSurfaceVariant,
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
  monoInput: {
    ...typography.monoMd,
    color: colors.onSurface,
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
  cardFooterText: {
    ...typography.bodySm,
    color: colors.onSurfaceVariant,
  },
  linkText: {
    ...typography.labelLg,
    color: colors.primary,
  },
});
