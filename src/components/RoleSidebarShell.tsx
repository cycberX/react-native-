import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  ALL_ROLES,
  ROLE_CONFIGS,
  SidebarItem,
  UserRole,
} from '../config/roleNavigation';
import { SocialdineLogo } from './SocialdineLogo';
import { colors, radii, shadows, typography } from '../theme/tokens';

const DRAWER_WIDTH = Math.min(292, Dimensions.get('window').width * 0.82);

interface RoleSidebarShellProps {
  role: UserRole;
  activeRoute: string;
  pageTitle: string;
  pageSubtitle?: string;
  userName?: string;
  userEmail?: string;
  onSelectRoute: (routeKey: string) => void;
  onSwitchRole?: (role: UserRole) => void;
  onSignOut: () => void;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
}

export function RoleSidebarShell({
  role,
  activeRoute,
  pageTitle,
  pageSubtitle,
  userName = 'Elena Rostova',
  userEmail = 'owner@hotelgroup.com',
  onSelectRoute,
  onSwitchRole,
  onSignOut,
  headerRight,
  children,
}: RoleSidebarShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [rolePickerOpen, setRolePickerOpen] = useState(false);
  const slideAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const config = ROLE_CONFIGS[role];

  useEffect(() => {
    if (drawerOpen) {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: -DRAWER_WIDTH,
          duration: 160,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 140,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [drawerOpen, slideAnim, fadeAnim]);

  const handleSelectNav = (item: SidebarItem) => {
    setDrawerOpen(false);
    onSelectRoute(item.key);
  };

  // Group nav items by section while preserving order
  const sections: Array<{ title: string; items: SidebarItem[] }> = [];
  config.navItems.forEach((item) => {
    const title = item.section || 'Menu';
    const existing = sections.find((s) => s.title === title);
    if (existing) {
      existing.items.push(item);
    } else {
      sections.push({ title, items: [item] });
    }
  });

  const initials = userName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const bottomItems = config.bottomNavKeys
    .map((key) => config.navItems.find((item) => item.key === key))
    .filter((item): item is SidebarItem => Boolean(item));

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      {/* Top App Bar */}
      <View style={styles.topBar}>
        <Pressable
          onPress={() => setDrawerOpen(true)}
          style={styles.menuButton}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Open navigation menu"
        >
          <MaterialIcons name="menu" size={24} color={colors.onSurface} />
        </Pressable>

        <View style={styles.topBarTitleWrap}>
          <Text style={styles.topBarTitle} numberOfLines={1}>
            {pageTitle}
          </Text>
          {pageSubtitle ? (
            <Text style={styles.topBarSubtitle} numberOfLines={1}>
              {pageSubtitle}
            </Text>
          ) : null}
        </View>

        {headerRight ? (
          headerRight
        ) : (
          <View style={[styles.rolePill, { backgroundColor: config.accentBg }]}>
            <View style={[styles.roleDot, { backgroundColor: config.accentColor }]} />
            <Text style={[styles.rolePillText, { color: config.accentColor }]}>
              {config.label}
            </Text>
          </View>
        )}
      </View>

      {/* Main Content */}
      <View style={styles.content}>{children}</View>

      {/* Role-Based Bottom Navigation Bar */}
      <View style={styles.bottomNav} accessibilityRole="tablist">
        {bottomItems.map((item) => {
          const active = item.key === activeRoute;
          return (
            <Pressable
              key={item.key}
              onPress={() => onSelectRoute(item.key)}
              style={({ pressed }) => [
                styles.bottomNavItem,
                pressed && !active && styles.bottomNavItemPressed,
              ]}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={item.label}
            >
              <View
                style={[
                  styles.bottomIconPill,
                  active && styles.bottomIconPillActive,
                ]}
              >
                <MaterialIcons
                  name={
                    item.icon === ('concierge-bell' as any)
                      ? 'room-service'
                      : item.icon
                  }
                  size={20}
                  color={active ? colors.primary : colors.onSurfaceVariant}
                />
                {item.badge ? <View style={styles.bottomLiveDot} /> : null}
              </View>
              <Text
                style={[
                  styles.bottomNavLabel,
                  active && styles.bottomNavLabelActive,
                ]}
                numberOfLines={1}
              >
                {item.bottomLabel || item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Slide-out Role Sidebar Drawer */}
      <Modal
        visible={drawerOpen}
        transparent
        animationType="none"
        onRequestClose={() => setDrawerOpen(false)}
      >
        <View style={styles.drawerOverlay}>
          <Animated.View style={[styles.backdrop, { opacity: fadeAnim }]}>
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={() => setDrawerOpen(false)}
              accessibilityLabel="Close navigation menu"
            />
          </Animated.View>

          <Animated.View
            style={[
              styles.drawerPanel,
              { transform: [{ translateX: slideAnim }] },
            ]}
          >
            <SafeAreaView style={styles.drawerSafe} edges={['top', 'bottom', 'left']}>
              {/* Drawer Brand Header */}
              <View style={styles.drawerHeader}>
                <View style={styles.brandRow}>
                  <SocialdineLogo size={34} />
                  <View style={styles.brandTextWrap}>
                    <Text style={styles.brandName}>Socialdine</Text>
                    <Text style={styles.brandSub}>{config.subtitle}</Text>
                  </View>
                </View>
                <Pressable
                  onPress={() => setDrawerOpen(false)}
                  style={styles.closeBtn}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Close menu"
                >
                  <MaterialIcons name="close" size={20} color={colors.onSurfaceVariant} />
                </Pressable>
              </View>

              {/* Current Role Badge / Switcher */}
              {onSwitchRole ? (
                <View style={styles.roleSwitchWrap}>
                  <Pressable
                    onPress={() => setRolePickerOpen((prev) => !prev)}
                    style={styles.roleSwitchBtn}
                    accessibilityRole="button"
                    accessibilityLabel="Switch role view"
                  >
                    <View style={styles.roleSwitchLeft}>
                      <View
                        style={[
                          styles.roleDot,
                          { backgroundColor: config.accentColor },
                        ]}
                      />
                      <Text style={styles.roleSwitchLabel}>
                        Role: {config.label}
                      </Text>
                    </View>
                    <MaterialIcons
                      name={rolePickerOpen ? 'expand-less' : 'expand-more'}
                      size={18}
                      color={colors.onSurfaceVariant}
                    />
                  </Pressable>

                  {rolePickerOpen ? (
                    <View style={styles.roleDropdown}>
                      {ALL_ROLES.map((r) => {
                        const rc = ROLE_CONFIGS[r];
                        const isSelected = r === role;
                        return (
                          <Pressable
                            key={r}
                            onPress={() => {
                              setRolePickerOpen(false);
                              setDrawerOpen(false);
                              onSwitchRole(r);
                            }}
                            style={[
                              styles.roleOption,
                              isSelected && styles.roleOptionActive,
                            ]}
                          >
                            <View
                              style={[
                                styles.roleDot,
                                { backgroundColor: rc.accentColor },
                              ]}
                            />
                            <Text
                              style={[
                                styles.roleOptionText,
                                isSelected && styles.roleOptionTextActive,
                              ]}
                            >
                              {rc.label}
                            </Text>
                            {isSelected ? (
                              <MaterialIcons
                                name="check"
                                size={16}
                                color={colors.primary}
                              />
                            ) : null}
                          </Pressable>
                        );
                      })}
                    </View>
                  ) : null}
                </View>
              ) : null}

              {/* Navigation Sections */}
              <ScrollView
                style={styles.navScroll}
                contentContainerStyle={styles.navScrollContent}
                showsVerticalScrollIndicator={false}
              >
                {sections.map((section) => (
                  <View key={section.title} style={styles.navSection}>
                    <Text style={styles.navSectionTitle}>{section.title}</Text>
                    {section.items.map((item) => {
                      const active = item.key === activeRoute;
                      return (
                        <Pressable
                          key={item.key}
                          onPress={() => handleSelectNav(item)}
                          style={({ pressed }) => [
                            styles.navItem,
                            active && styles.navItemActive,
                            pressed && !active && styles.navItemPressed,
                          ]}
                          accessibilityRole="button"
                          accessibilityState={{ selected: active }}
                        >
                          <MaterialIcons
                            name={item.icon === ('concierge-bell' as any) ? 'room-service' : item.icon}
                            size={20}
                            color={active ? colors.onPrimary : colors.onSurfaceVariant}
                          />
                          <Text
                            style={[
                              styles.navItemLabel,
                              active && styles.navItemLabelActive,
                            ]}
                            numberOfLines={1}
                          >
                            {item.label}
                          </Text>
                          {item.badge ? (
                            <View
                              style={[
                                styles.navBadge,
                                active && styles.navBadgeActive,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.navBadgeText,
                                  active && styles.navBadgeTextActive,
                                ]}
                              >
                                {item.badge}
                              </Text>
                            </View>
                          ) : null}
                        </Pressable>
                      );
                    })}
                  </View>
                ))}
              </ScrollView>

              {/* Drawer User Footer */}
              <View style={styles.drawerFooter}>
                <View style={styles.userRow}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{initials || 'U'}</Text>
                  </View>
                  <View style={styles.userMeta}>
                    <Text style={styles.userName} numberOfLines={1}>
                      {userName}
                    </Text>
                    <Text style={styles.userEmail} numberOfLines={1}>
                      {userEmail}
                    </Text>
                  </View>
                </View>

                <Pressable
                  onPress={() => {
                    setDrawerOpen(false);
                    onSignOut();
                  }}
                  style={({ pressed }) => [
                    styles.logoutBtn,
                    pressed && styles.logoutBtnPressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Sign out"
                >
                  <MaterialIcons name="logout" size={18} color={colors.error} />
                  <Text style={styles.logoutText}>Sign out</Text>
                </Pressable>
              </View>
            </SafeAreaView>
          </Animated.View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.surfaceContainerLowest,
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
  },
  menuButton: {
    width: 40,
    height: 40,
    borderRadius: radii.default,
    backgroundColor: colors.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitleWrap: {
    flex: 1,
  },
  topBarTitle: {
    ...typography.titleMd,
    color: colors.onSurface,
  },
  topBarSubtitle: {
    ...typography.labelSm,
    color: colors.onSurfaceVariant,
  },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: radii.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  roleDot: {
    width: 6,
    height: 6,
    borderRadius: radii.full,
  },
  rolePillText: {
    ...typography.labelSm,
  },
  content: {
    flex: 1,
  },
  bottomNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: colors.surfaceContainerLowest,
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
    paddingHorizontal: 6,
    paddingTop: 8,
    paddingBottom: 6,
  },
  bottomNavItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 2,
    borderRadius: radii.default,
  },
  bottomNavItemPressed: {
    backgroundColor: colors.surfaceContainerLow,
  },
  bottomIconPill: {
    position: 'relative',
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomIconPillActive: {
    backgroundColor: colors.surfaceVariant,
  },
  bottomLiveDot: {
    position: 'absolute',
    top: 3,
    right: 10,
    width: 6,
    height: 6,
    borderRadius: radii.full,
    backgroundColor: colors.secondary,
  },
  bottomNavLabel: {
    ...typography.labelSm,
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
  bottomNavLabelActive: {
    color: colors.primary,
    fontFamily: typography.titleSm.fontFamily,
  },
  drawerOverlay: {
    flex: 1,
    flexDirection: 'row',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(31, 27, 23, 0.45)',
  },
  drawerPanel: {
    width: DRAWER_WIDTH,
    height: '100%',
    backgroundColor: colors.surfaceContainerLowest,
    borderRightWidth: 1,
    borderRightColor: colors.outlineVariant,
    ...shadows.overlay,
  },
  drawerSafe: {
    flex: 1,
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  brandTextWrap: {
    flex: 1,
  },
  brandName: {
    ...typography.titleLg,
    color: colors.onSurface,
  },
  brandSub: {
    ...typography.labelSm,
    color: colors.onSurfaceVariant,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: radii.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleSwitchWrap: {
    paddingHorizontal: 14,
    paddingTop: 12,
  },
  roleSwitchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: radii.default,
    backgroundColor: colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  roleSwitchLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  roleSwitchLabel: {
    ...typography.labelMd,
    color: colors.onSurface,
  },
  roleDropdown: {
    marginTop: 6,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    overflow: 'hidden',
  },
  roleOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceContainer,
  },
  roleOptionActive: {
    backgroundColor: colors.surfaceContainerLow,
  },
  roleOptionText: {
    ...typography.bodySm,
    color: colors.onSurface,
    flex: 1,
  },
  roleOptionTextActive: {
    ...typography.labelMd,
    color: colors.primary,
  },
  navScroll: {
    flex: 1,
  },
  navScrollContent: {
    paddingHorizontal: 12,
    paddingVertical: 14,
    gap: 16,
  },
  navSection: {
    gap: 4,
  },
  navSectionTitle: {
    ...typography.labelSm,
    color: colors.onSurfaceVariant,
    paddingHorizontal: 10,
    paddingBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: radii.default,
  },
  navItemActive: {
    backgroundColor: colors.primary,
  },
  navItemPressed: {
    backgroundColor: colors.surfaceContainerLow,
  },
  navItemLabel: {
    ...typography.labelLg,
    color: colors.onSurface,
    flex: 1,
  },
  navItemLabelActive: {
    color: colors.onPrimary,
  },
  navBadge: {
    borderRadius: radii.sm,
    backgroundColor: colors.secondaryContainer,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  navBadgeActive: {
    backgroundColor: 'rgba(255, 175, 113, 0.25)',
  },
  navBadgeText: {
    ...typography.labelSm,
    fontSize: 10,
    color: colors.onSecondaryContainer,
  },
  navBadgeTextActive: {
    color: colors.secondaryContainer,
  },
  drawerFooter: {
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
    padding: 14,
    gap: 12,
    backgroundColor: colors.surfaceContainerLow,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: radii.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    ...typography.labelMd,
    color: colors.onPrimary,
  },
  userMeta: {
    flex: 1,
  },
  userName: {
    ...typography.titleSm,
    color: colors.onSurface,
  },
  userEmail: {
    ...typography.labelSm,
    color: colors.onSurfaceVariant,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 40,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: 'rgba(186, 26, 26, 0.25)',
    backgroundColor: colors.surfaceContainerLowest,
  },
  logoutBtnPressed: {
    backgroundColor: colors.errorContainer,
  },
  logoutText: {
    ...typography.labelMd,
    color: colors.error,
  },
});
