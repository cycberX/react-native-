import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { colors, radii, shadows, typography } from '../theme/tokens';

interface MenuCategoryToggleProps {
  active: 'menu' | 'category';
  onChange: (target: 'menu' | 'category') => void;
}

export function MenuCategoryToggle({ active, onChange }: MenuCategoryToggleProps) {
  return (
    <View style={styles.wrap} accessibilityRole="tablist">
      <Pressable
        onPress={() => onChange('menu')}
        style={({ pressed }) => [
          styles.tab,
          active === 'menu' && styles.tabActive,
          pressed && active !== 'menu' && styles.tabPressed,
        ]}
        accessibilityRole="tab"
        accessibilityState={{ selected: active === 'menu' }}
      >
        <MaterialIcons
          name="restaurant-menu"
          size={17}
          color={active === 'menu' ? colors.onPrimary : colors.onSurfaceVariant}
        />
        <Text
          style={[
            styles.label,
            active === 'menu' && styles.labelActive,
          ]}
        >
          Menu
        </Text>
      </Pressable>

      <Pressable
        onPress={() => onChange('category')}
        style={({ pressed }) => [
          styles.tab,
          active === 'category' && styles.tabActive,
          pressed && active !== 'category' && styles.tabPressed,
        ]}
        accessibilityRole="tab"
        accessibilityState={{ selected: active === 'category' }}
      >
        <MaterialIcons
          name="category"
          size={17}
          color={active === 'category' ? colors.onPrimary : colors.onSurfaceVariant}
        />
        <Text
          style={[
            styles.label,
            active === 'category' && styles.labelActive,
          ]}
        >
          Category
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceContainerHigh,
    borderRadius: radii.full,
    padding: 4,
    gap: 4,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 10,
    borderRadius: radii.full,
  },
  tabActive: {
    backgroundColor: colors.primary,
    ...shadows.card,
  },
  tabPressed: {
    backgroundColor: colors.surfaceContainer,
  },
  label: {
    ...typography.labelLg,
    color: colors.onSurfaceVariant,
  },
  labelActive: {
    color: colors.onPrimary,
  },
});
