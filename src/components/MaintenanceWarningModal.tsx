import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { colors, fonts, radii, shadows } from '../theme/tokens';

interface MaintenanceWarningModalProps {
  visible: boolean;
  title?: string;
  message?: string;
  scheduledAt?: string;
  estimatedBackAt?: string;
  onClose: () => void;
}

export function MaintenanceWarningModal({
  visible,
  title = 'Upcoming Maintenance',
  message = 'Scheduled server maintenance will begin soon. Please save your work and complete pending orders.',
  scheduledAt,
  estimatedBackAt,
  onClose,
}: MaintenanceWarningModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={styles.dismissLayer} onPress={onClose} />
        <View style={styles.card}>
          <View style={styles.headerRow}>
            <View style={styles.badgeRow}>
              <MaterialIcons name="warning-amber" size={18} color={colors.warning} />
              <Text style={styles.badgeText}>MAINTENANCE NOTICE</Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={8}>
              <MaterialIcons name="close" size={20} color={colors.onSurface} />
            </Pressable>
          </View>

          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>

          {scheduledAt || estimatedBackAt ? (
            <View style={styles.timeBox}>
              {scheduledAt ? (
                <View style={styles.timeRow}>
                  <MaterialIcons name="schedule" size={16} color={colors.warning} />
                  <Text style={styles.timeLabel}>Starts:</Text>
                  <Text style={styles.timeVal}>{scheduledAt}</Text>
                </View>
              ) : null}
              {estimatedBackAt ? (
                <View style={styles.timeRow}>
                  <MaterialIcons name="update" size={16} color={colors.primary} />
                  <Text style={styles.timeLabel}>Back by:</Text>
                  <Text style={styles.timeVal}>{estimatedBackAt}</Text>
                </View>
              ) : null}
            </View>
          ) : null}

          <Pressable
            onPress={onClose}
            style={({ pressed }) => [styles.ackBtn, pressed && styles.pressed]}
          >
            <Text style={styles.ackBtnText}>Got it</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(31, 27, 23, 0.48)',
    justifyContent: 'center',
    padding: 20,
  },
  dismissLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  card: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: '#E59B69',
    padding: 20,
    gap: 12,
    ...shadows.overlay,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.warningContainer,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.full,
  },
  badgeText: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    letterSpacing: 0.6,
    color: colors.onWarningContainer,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: fonts.headline,
    fontSize: 21,
    color: colors.onSurface,
  },
  message: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
    color: colors.onSurfaceVariant,
  },
  timeBox: {
    backgroundColor: colors.surfaceContainerLow,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 12,
    gap: 6,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timeLabel: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
    color: colors.onSurfaceVariant,
  },
  timeVal: {
    fontFamily: fonts.monoMedium,
    fontSize: 12,
    color: colors.onSurface,
    flex: 1,
  },
  ackBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.default,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 4,
  },
  ackBtnText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.onPrimary,
  },
  pressed: {
    opacity: 0.85,
  },
});
