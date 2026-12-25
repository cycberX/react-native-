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

const OTP_LENGTH = 6;
const RESEND_SECONDS = 45;

export interface OtpVerificationScreenProps {
  email?: string;
  onVerifyOtp?: (code: string) => Promise<void> | void;
  onResendOtp?: () => Promise<void> | void;
  onContinueToReset?: (code: string) => void;
  onBackToForgot?: () => void;
  onBackToLogin?: () => void;
}

export function OtpVerificationScreen({
  email = 'elena@hotelgroup.com',
  onVerifyOtp,
  onResendOtp,
  onContinueToReset,
  onBackToForgot,
  onBackToLogin,
}: OtpVerificationScreenProps) {
  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const [error, setError] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRefs = useRef<Array<React.ComponentRef<typeof TextInput> | null>>([]);

  useEffect(() => {
    const interval = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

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

  const handleDigitChange = (value: string, index: number) => {
    const cleaned = value.replace(/\D/g, '');
    if (error) setError(false);

    // Handle pasting a full/partial OTP code
    if (cleaned.length > 1) {
      const next = [...digits];
      const pasted = cleaned.slice(0, OTP_LENGTH - index).split('');
      pasted.forEach((char, offset) => {
        next[index + offset] = char;
      });
      setDigits(next);
      const targetIndex = Math.min(index + pasted.length, OTP_LENGTH - 1);
      inputRefs.current[targetIndex]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = cleaned.slice(0, 1);
    setDigits(next);

    if (cleaned && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (key: string, index: number) => {
    if (key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleResend = async () => {
    try {
      if (onResendOtp) {
        await onResendOtp();
      }
      setSecondsLeft(RESEND_SECONDS);
      setDigits(Array(OTP_LENGTH).fill(''));
      setError(false);
      inputRefs.current[0]?.focus();
      showToast('New code sent');
    } catch {
      showToast('Could not resend code. Please try again.', true);
    }
  };

  const handleSubmit = async () => {
    const code = digits.join('');
    const ok = code.length === OTP_LENGTH;
    setError(!ok);
    if (!ok) return;

    setIsVerifying(true);
    try {
      if (onVerifyOtp) {
        await onVerifyOtp(code);
      } else {
        await new Promise((resolve) => setTimeout(resolve, 400));
      }
      showToast(`Code ${code} verified`);
      onContinueToReset?.(code);
    } catch {
      showToast('Invalid verification code. Please try again.', true);
    } finally {
      setIsVerifying(false);
    }
  };

  const formattedTimer = `00:${String(secondsLeft).padStart(2, '0')}`;

  return (
    <AuthShell
      badgeLabel="Step 2 of 3"
      footerLabel="OTP Verification"
      toast={toast}
      onDismissToast={() => setToast(null)}
      onBrandPress={onBackToLogin}
    >
      <View style={styles.cardHeader}>
        <View style={styles.iconBox}>
          <MaterialIcons name="mark-email-read" size={22} color={colors.primary} />
        </View>
        <Text style={styles.headline}>Enter OTP code</Text>
        <Text style={styles.subtitle}>
          Sent to <Text style={styles.emailHighlight}>{email}</Text>
        </Text>
      </View>

      <View style={styles.form}>
        {/* 6-digit code */}
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>6-digit code</Text>
          <View style={styles.otpRow}>
            {digits.map((digit, index) => (
              <TextInput
                key={index}
                ref={(ref) => {
                  inputRefs.current[index] = ref;
                }}
                style={[
                  styles.otpBox,
                  focusedIndex === index && styles.otpBoxFocused,
                  error && styles.otpBoxError,
                ]}
                value={digit}
                onChangeText={(value) => handleDigitChange(value, index)}
                onKeyPress={({ nativeEvent }) => handleKeyPress(nativeEvent.key, index)}
                onFocus={() => setFocusedIndex(index)}
                onBlur={() => setFocusedIndex(null)}
                keyboardType="number-pad"
                maxLength={OTP_LENGTH}
                textContentType="oneTimeCode"
                selectTextOnFocus
                accessibilityLabel={`Digit ${index + 1}`}
              />
            ))}
          </View>
          {error ? (
            <Text style={styles.errorText} accessibilityRole="alert">
              Enter all 6 digits.
            </Text>
          ) : null}
        </View>

        {/* Timer & Resend bar */}
        <View style={styles.timerRow}>
          <Text style={styles.timerText}>
            Expires{' '}
            <Text style={styles.timerValue}>{formattedTimer}</Text>
          </Text>
          <Pressable
            onPress={handleResend}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Resend code"
          >
            <Text style={styles.resendText}>Resend</Text>
          </Pressable>
        </View>

        {/* Verify button */}
        <Pressable
          onPress={handleSubmit}
          disabled={isVerifying}
          style={({ pressed }) => [
            styles.submitButton,
            pressed && !isVerifying && styles.submitButtonPressed,
            isVerifying && styles.submitButtonDisabled,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Verify code"
          accessibilityState={{ disabled: isVerifying, busy: isVerifying }}
        >
          {isVerifying ? (
            <>
              <ActivityIndicator size="small" color={colors.onPrimary} />
              <Text style={styles.submitButtonText}>Verifying...</Text>
            </>
          ) : (
            <Text style={styles.submitButtonText}>Verify code</Text>
          )}
        </Pressable>
      </View>

      <View style={styles.cardFooter}>
        <Pressable
          onPress={() => onContinueToReset?.(digits.join(''))}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Continue to reset password"
        >
          <Text style={styles.footerLink}>Continue to reset password →</Text>
        </Pressable>
        {onBackToForgot ? (
          <Pressable
            onPress={onBackToForgot}
            hitSlop={6}
            style={styles.backButton}
            accessibilityRole="button"
            accessibilityLabel="Change email"
          >
            <Text style={styles.backLinkText}>Change email</Text>
          </Pressable>
        ) : null}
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
  emailHighlight: {
    ...typography.labelMd,
    color: colors.onSurface,
  },
  form: {
    gap: 16,
  },
  fieldGroup: {
    gap: 8,
  },
  label: {
    ...typography.labelMd,
    color: colors.onSurface,
  },
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  otpBox: {
    flex: 1,
    height: 48,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    textAlign: 'center',
    fontFamily: typography.monoMd.fontFamily,
    fontSize: 18,
    color: colors.onSurface,
    padding: 0,
  },
  otpBoxFocused: {
    borderColor: colors.primary,
    borderWidth: 1.5,
  },
  otpBoxError: {
    borderColor: colors.error,
  },
  errorText: {
    ...typography.bodySm,
    color: colors.error,
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: radii.default,
    backgroundColor: colors.surfaceContainerLow,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  timerText: {
    ...typography.bodySm,
    color: colors.onSurfaceVariant,
  },
  timerValue: {
    ...typography.monoMd,
    color: colors.onSurface,
    fontVariant: ['tabular-nums'],
  },
  resendText: {
    ...typography.labelMd,
    color: colors.primary,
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
    gap: 10,
  },
  footerLink: {
    ...typography.labelMd,
    color: colors.primary,
  },
  backButton: {
    paddingVertical: 2,
  },
  backLinkText: {
    ...typography.labelSm,
    color: colors.onSurfaceVariant,
  },
});
