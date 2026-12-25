import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import {
  apiRegistry,
  getApiErrorMessage,
  type ApiStaffMember,
  type StaffRole,
} from '../../api';
import { SkeletonBox } from '../../components/SkeletonLoader';
import { colors, radii, shadows, typography } from '../../theme/tokens';

const ROLES: StaffRole[] = ['receptionist', 'billing', 'waiter', 'chef'];

interface ManagerStaffScreenProps {
  hotelId: string;
}

export function ManagerStaffScreen({ hotelId }: ManagerStaffScreenProps) {
  const [staff, setStaff] = useState<ApiStaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<ApiStaffMember | null>(null);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<StaffRole>('waiter');
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const loadStaff = useCallback(
    async (isRefresh = false) => {
      if (!hotelId) {
        setLoading(false);
        return;
      }
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const res = await apiRegistry.staff.list({ hotelId });
        setStaff(res.data ?? []);
      } catch (err) {
        setError(getApiErrorMessage(err, 'Failed to load staff.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [hotelId]
  );

  useEffect(() => {
    void loadStaff(false);
  }, [loadStaff]);

  const openCreateModal = () => {
    setEditingMember(null);
    setName('');
    setEmail('');
    setPhone('');
    setPassword('');
    setShowPassword(false);
    setRole('waiter');
    setDropdownOpen(false);
    setModalOpen(true);
  };

  const openEditModal = (member: ApiStaffMember) => {
    setEditingMember(member);
    setName(member.name);
    setEmail(member.email);
    setPhone(member.phone || '');
    setPassword('');
    setShowPassword(false);
    setRole(member.role);
    setDropdownOpen(false);
    setModalOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (editingMember) {
        const res = await apiRegistry.staff.updateRole(editingMember.id, {
          hotelId,
          role,
        });
        setStaff((prev) =>
          prev.map((m) => (m.id === editingMember.id ? res.data : m))
        );
        setModalOpen(false);
      } else {
        if (!name.trim() || !email.trim()) {
          Alert.alert('Missing fields', 'Enter staff name and email.');
          setSaving(false);
          return;
        }
        if (password.length < 8) {
          Alert.alert('Password required', 'Password must be at least 8 characters.');
          setSaving(false);
          return;
        }
        const res = await apiRegistry.staff.create({
          hotelId,
          name: name.trim(),
          email: email.trim(),
          password,
          role,
          ...(phone.trim() ? { phone: phone.trim() } : {}),
        });
        setStaff((prev) => [res.data, ...prev]);
        setModalOpen(false);
      }
    } catch (err) {
      Alert.alert('Save failed', getApiErrorMessage(err, 'Could not save staff member.'));
    } finally {
      setSaving(false);
    }
  };

  const removeStaff = (m: ApiStaffMember) => {
    Alert.alert('Delete staff?', `Remove ${m.name} from your hotel team?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiRegistry.staff.remove(m.id, hotelId);
            setStaff((p) => p.filter((x) => x.id !== m.id));
          } catch (err) {
            Alert.alert('Delete failed', getApiErrorMessage(err, 'Could not remove staff member.'));
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadStaff(true)}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      >
        <Pressable onPress={openCreateModal} style={styles.addBtn}>
          <MaterialIcons name="person-add" size={18} color={colors.onPrimary} />
          <Text style={styles.addBtnText}>Add staff member</Text>
        </Pressable>

        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable onPress={() => void loadStaff(false)} hitSlop={6}>
              <Text style={styles.retryText}>Retry</Text>
            </Pressable>
          </View>
        ) : null}

        {loading && staff.length === 0 ? (
          <View style={styles.listGap}>
            {[1, 2, 3].map((k) => (
              <View key={k} style={styles.card}>
                <View style={styles.top}>
                  <SkeletonBox width={42} height={42} borderRadius={radii.full} />
                  <View style={styles.meta}>
                    <SkeletonBox width="56%" height={15} />
                    <SkeletonBox width="70%" height={12} />
                    <SkeletonBox width="44%" height={12} />
                  </View>
                </View>
              </View>
            ))}
          </View>
        ) : staff.length === 0 ? (
          <View style={styles.emptyCard}>
            <MaterialIcons name="groups" size={28} color={colors.outline} />
            <Text style={styles.emptyText}>No staff members yet. Add your first one.</Text>
          </View>
        ) : (
          staff.map((m) => (
            <View key={m.id} style={styles.card}>
              <View style={styles.top}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {m.name.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.meta}>
                  <Text style={styles.name}>{m.name}</Text>
                  <Text style={styles.email}>{m.email}</Text>
                  <Text style={styles.phone}>{m.phone || '—'}</Text>
                </View>
              </View>

              <View style={styles.footer}>
                <View style={styles.rolePill}>
                  <Text style={styles.roleText}>{m.role.toUpperCase()}</Text>
                </View>
                <View style={styles.actions}>
                  <Pressable
                    onPress={() => openEditModal(m)}
                    style={styles.editBtn}
                    hitSlop={6}
                    accessibilityLabel={`Edit ${m.name} role`}
                  >
                    <MaterialIcons name="edit" size={17} color={colors.primary} />
                  </Pressable>
                  <Pressable
                    onPress={() => removeStaff(m)}
                    style={styles.deleteBtn}
                    hitSlop={6}
                    accessibilityLabel={`Delete ${m.name}`}
                  >
                    <MaterialIcons name="delete-outline" size={17} color={colors.error} />
                  </Pressable>
                </View>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <Modal visible={modalOpen} transparent animationType="fade" onRequestClose={() => setModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setModalOpen(false)} />
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingMember ? 'Update staff role' : 'Create staff member'}
              </Text>
              <Pressable onPress={() => setModalOpen(false)} hitSlop={8}>
                <MaterialIcons name="close" size={20} color={colors.onSurfaceVariant} />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
              {!editingMember ? (
                <>
                  <View style={styles.field}>
                    <Text style={styles.label}>Name</Text>
                    <TextInput
                      style={styles.input}
                      value={name}
                      onChangeText={setName}
                      placeholder="Full name"
                    />
                  </View>

                  <View style={styles.field}>
                    <Text style={styles.label}>Email</Text>
                    <TextInput
                      style={styles.input}
                      value={email}
                      onChangeText={setEmail}
                      placeholder="staff@hotel.com"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                  </View>

                  <View style={styles.field}>
                    <Text style={styles.label}>Phone no</Text>
                    <TextInput
                      style={[styles.input, styles.monoInput]}
                      value={phone}
                      onChangeText={setPhone}
                      placeholder="+91 98200 00000"
                      keyboardType="phone-pad"
                    />
                  </View>

                  <View style={styles.field}>
                    <Text style={styles.label}>Password</Text>
                    <View style={styles.passwordWrap}>
                      <TextInput
                        style={styles.passwordInput}
                        value={password}
                        onChangeText={setPassword}
                        placeholder="Minimum 8 characters"
                        secureTextEntry={!showPassword}
                        autoCapitalize="none"
                        autoCorrect={false}
                      />
                      <Pressable onPress={() => setShowPassword((prev) => !prev)} style={styles.eyeBtn} hitSlop={6}>
                        <MaterialIcons
                          name={showPassword ? 'visibility-off' : 'visibility'}
                          size={18}
                          color={colors.onSurfaceVariant}
                        />
                      </Pressable>
                    </View>
                  </View>
                </>
              ) : (
                <Text style={styles.editSub}>
                  Updating role for {editingMember.name} ({editingMember.email})
                </Text>
              )}

              <View style={styles.field}>
                <Text style={styles.label}>Role</Text>
                <Pressable
                  onPress={() => setDropdownOpen((prev) => !prev)}
                  style={styles.dropdownTrigger}
                >
                  <Text style={styles.dropdownText}>
                    {role.charAt(0).toUpperCase() + role.slice(1)}
                  </Text>
                  <MaterialIcons
                    name={dropdownOpen ? 'expand-less' : 'expand-more'}
                    size={20}
                    color={colors.onSurfaceVariant}
                  />
                </Pressable>
                {dropdownOpen ? (
                  <View style={styles.dropdownList}>
                    {ROLES.map((r) => (
                      <Pressable
                        key={r}
                        onPress={() => {
                          setRole(r);
                          setDropdownOpen(false);
                        }}
                        style={[styles.dropdownItem, r === role && styles.dropdownItemActive]}
                      >
                        <Text
                          style={[
                            styles.dropdownItemText,
                            r === role && styles.dropdownItemTextActive,
                          ]}
                        >
                          {r.charAt(0).toUpperCase() + r.slice(1)}
                        </Text>
                        {r === role ? (
                          <MaterialIcons name="check" size={16} color={colors.primary} />
                        ) : null}
                      </Pressable>
                    ))}
                  </View>
                ) : null}
              </View>

              <Pressable
                onPress={() => void handleSave()}
                disabled={saving}
                style={[styles.submitBtn, saving && { opacity: 0.7 }]}
              >
                {saving ? (
                  <ActivityIndicator size="small" color={colors.onPrimary} />
                ) : (
                  <Text style={styles.submitBtnText}>
                    {editingMember ? 'Update role' : 'Create staff'}
                  </Text>
                )}
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  container: { padding: 16, gap: 12, paddingBottom: 108 },
  listGap: { gap: 12 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 46,
    borderRadius: radii.default,
    backgroundColor: colors.primary,
    ...shadows.card,
  },
  addBtnText: { ...typography.labelLg, color: colors.onPrimary },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    borderRadius: radii.default,
    backgroundColor: colors.errorContainer,
    padding: 12,
  },
  errorText: { ...typography.bodySm, color: colors.onErrorContainer, flex: 1 },
  retryText: { ...typography.labelMd, color: colors.primary },
  emptyCard: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptyText: { ...typography.bodySm, color: colors.onSurfaceVariant, textAlign: 'center' },
  card: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 14,
    gap: 10,
    ...shadows.card,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { ...typography.labelMd, color: colors.primary },
  meta: { flex: 1, gap: 2 },
  name: { ...typography.titleSm, color: colors.onSurface },
  email: { ...typography.monoSm, color: colors.onSurfaceVariant },
  phone: { ...typography.monoSm, color: colors.onSurfaceVariant },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.surfaceContainer,
    paddingTop: 10,
  },
  rolePill: {
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  roleText: { ...typography.monoSm, color: colors.primary },
  actions: { flexDirection: 'row', gap: 8 },
  editBtn: {
    width: 34,
    height: 34,
    borderRadius: radii.default,
    backgroundColor: colors.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtn: {
    width: 34,
    height: 34,
    borderRadius: radii.default,
    backgroundColor: colors.errorContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(31, 27, 23, 0.45)', justifyContent: 'center', padding: 14 },
  modalCard: {
    maxHeight: '90%',
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    overflow: 'hidden',
    ...shadows.overlay,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  modalTitle: { ...typography.titleLg, color: colors.onSurface },
  modalBody: { padding: 16, gap: 12 },
  editSub: { ...typography.bodySm, color: colors.onSurfaceVariant },
  field: { gap: 5 },
  label: { ...typography.labelMd, color: colors.onSurface },
  input: {
    minHeight: 42,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    paddingHorizontal: 12,
    ...typography.bodyMd,
    color: colors.onSurface,
  },
  monoInput: { ...typography.monoMd },
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 42,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
  },
  passwordInput: { flex: 1, paddingHorizontal: 12, ...typography.bodyMd, color: colors.onSurface },
  eyeBtn: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  dropdownTrigger: {
    minHeight: 42,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dropdownText: { ...typography.bodyMd, color: colors.onSurface },
  dropdownList: {
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    overflow: 'hidden',
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceContainer,
  },
  dropdownItemActive: { backgroundColor: colors.surfaceContainerLow },
  dropdownItemText: { ...typography.bodySm, color: colors.onSurface },
  dropdownItemTextActive: { ...typography.labelMd, color: colors.primary },
  submitBtn: {
    marginTop: 4,
    minHeight: 46,
    borderRadius: radii.default,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnText: { ...typography.labelLg, color: colors.onPrimary },
});
