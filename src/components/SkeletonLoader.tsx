import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, type ViewStyle } from 'react-native';

import { colors, radii, shadows } from '../theme/tokens';

interface SkeletonBoxProps {
  width?: number | `${number}%`;
  height: number;
  borderRadius?: number;
  style?: ViewStyle;
}

export function SkeletonBox({
  width = '100%',
  height,
  borderRadius = radii.sm,
  style,
}: SkeletonBoxProps) {
  const pulse = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 680,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.45,
          duration: 680,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: colors.surfaceContainerHighest,
          opacity: pulse,
        },
        style,
      ]}
    />
  );
}

export function HotelCardSkeleton({ count = 3 }: { count?: number }) {
  return (
    <View style={styles.list}>
      {Array.from({ length: count }).map((_, idx) => (
        <View key={idx} style={styles.card}>
          <View style={styles.row}>
            <SkeletonBox width={44} height={44} borderRadius={radii.default} />
            <View style={styles.flexGap}>
              <SkeletonBox width="68%" height={16} />
              <SkeletonBox width="44%" height={12} />
            </View>
            <SkeletonBox width={54} height={22} borderRadius={radii.sm} />
          </View>
          <View style={styles.metaRow}>
            <SkeletonBox width={78} height={14} />
            <SkeletonBox width={70} height={14} />
            <SkeletonBox width={68} height={14} />
          </View>
          <View style={styles.actionRow}>
            <SkeletonBox width="70%" height={44} borderRadius={radii.default} />
            <SkeletonBox width={44} height={44} borderRadius={radii.default} />
            <SkeletonBox width={44} height={44} borderRadius={radii.default} />
          </View>
        </View>
      ))}
    </View>
  );
}

export function ProfileSkeleton() {
  return (
    <View style={styles.screenPad}>
      <View style={styles.card}>
        <View style={styles.row}>
          <SkeletonBox width={56} height={56} borderRadius={radii.full} />
          <View style={styles.flexGap}>
            <SkeletonBox width="58%" height={18} />
            <SkeletonBox width="72%" height={13} />
            <SkeletonBox width={64} height={18} borderRadius={radii.sm} />
          </View>
        </View>
      </View>

      <View style={styles.card}>
        <SkeletonBox width="38%" height={16} />
        <View style={styles.fieldGap}>
          <SkeletonBox width="28%" height={12} />
          <SkeletonBox height={44} borderRadius={radii.default} />
        </View>
        <View style={styles.fieldGap}>
          <SkeletonBox width="24%" height={12} />
          <SkeletonBox height={44} borderRadius={radii.default} />
        </View>
        <View style={styles.fieldGap}>
          <SkeletonBox width="34%" height={12} />
          <SkeletonBox height={44} borderRadius={radii.default} />
        </View>
        <View style={styles.fieldGap}>
          <SkeletonBox width="40%" height={12} />
          <SkeletonBox height={72} borderRadius={radii.default} />
        </View>
        <SkeletonBox height={46} borderRadius={radii.default} />
      </View>
    </View>
  );
}

export function SessionListSkeleton({ count = 2 }: { count?: number }) {
  return (
    <View style={styles.listSmall}>
      {Array.from({ length: count }).map((_, idx) => (
        <View key={idx} style={styles.sessionCard}>
          <SkeletonBox width={36} height={36} borderRadius={radii.default} />
          <View style={styles.flexGap}>
            <SkeletonBox width="64%" height={14} />
            <SkeletonBox width="46%" height={11} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screenPad: { padding: 16, gap: 16 },
  list: { gap: 14 },
  listSmall: { gap: 10 },
  card: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 16,
    gap: 14,
    ...shadows.card,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flexGap: { flex: 1, gap: 6 },
  metaRow: {
    flexDirection: 'row',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceContainer,
    paddingTop: 12,
  },
  actionRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  fieldGap: { gap: 6 },
  sessionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: radii.default,
    backgroundColor: colors.surfaceContainerLow,
    padding: 12,
  },
});
