import React, { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { colors, radii, shadows, typography } from '../../theme/tokens';

type StaffRole = 'manager' | 'receptionist' | 'billing' | 'waiter' | 'chef';
type AttendanceStatus = 'present' | 'absent' | 'late' | 'leave';

interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  hotel: string;
  attendance: AttendanceStatus;
}

const INITIAL_STAFF: StaffMember[] = [
  { id: 's1', name: 'Aarav Mehta', email: 'aarav@grand.com', role: 'manager', hotel: 'The Grand Conservatory', attendance: 'present' },
  { id: 's2', name: 'Kabir Sharma', email: 'kabir@grand.com', role: 'chef', hotel: 'The Grand Conservatory', attendance: 'present' },
  { id: 's3', name: 'Neha Kulkarni', email: 'neha@grand.com', role: 'waiter', hotel: 'The Grand Conservatory', attendance: 'late' },
  { id: 's4', name: 'Vikram Joshi', email: 'vikram@grand.com', role: 'billing', hotel: 'Emerald Courtyard', attendance: 'present' },
  { id: 's5', name: 'Ananya Das', email: 'ananya@grand.com', role: 'receptionist', hotel: 'Alabaster Heritage', attendance: 'leave' },
];

const STAFF_ROLES: StaffRole[] = ['manager', 'receptionist', 'billing', 'waiter', 'chef'];
const ATTENDANCE_OPTIONS: AttendanceStatus[] = ['present', 'absent', 'late', 'leave'];

export function OwnerStaffScreen() {
  const [tab, setTab] = useState<'directory' | 'attendance'>('directory');
  const [staff, setStaff] = useState<StaffMember[]>(INITIAL_STAFF);
  const [modalOpen, setModalOpen] = useState(false);

  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<StaffRole>('waiter');

  const handleAddStaff = () => {
    if (!newName.trim() || !newEmail.trim()) {
      Alert.alert('Missing fields', 'Enter staff name and email.');
      return;
    }
    setStaff((prev) => [
      {
        id: `s_${Date.now()}`,
        name: newName.trim(),
        email: newEmail.trim(),
        role: newRole,
        hotel: 'The Grand Conservatory',
        attendance: 'present',
      },
      ...prev,
    ]);
    setNewName('');
    setNewEmail('');
    setNewRole('waiter');
    setModalOpen(false);
  };

  const handleCycleRole = (id: string) => {
    setStaff((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m;
        const idx = STAFF_ROLES.indexOf(m.role);
        return { ...m, role: STAFF_ROLES[(idx + 1) % STAFF_ROLES.length] };
      })
    );
  };

  const handleSetAttendance = (id: string, status: AttendanceStatus) => {
    setStaff((prev) => prev.map((m) => (m.id === id ? { ...m, attendance: status } : m)));
  };

  const handleRemove = (member: StaffMember) => {
    Alert.alert('Remove staff?', `Deactivate ${member.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => setStaff((prev) => prev.filter((m) => m.id !== member.id)),
      },
    ]);
  };

  const presentCount = staff.filter((s) => s.attendance === 'present').length;

  return (
    <View style={styles.screen}>
      {/* Segmented Tabs */}
      <View style={styles.tabBar}>
        <Pressable
          onPress={() => setTab('directory')}
          style={[styles.tabBtn, tab === 'directory' && styles.tabBtnActive]}
        >
          <Text style={[styles.tabText, tab === 'directory' && styles.tabTextActive]}>
            Staff Directory ({staff.length})
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setTab('attendance')}
          style={[styles.tabBtn, tab === 'attendance' && styles.tabBtnActive]}
        >
          <Text style={[styles.tabText, tab === 'attendance' && styles.tabTextActive]}>
            Attendance ({presentCount}/{staff.length})
          </Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {tab === 'directory' ? (
          <>
            <Pressable onPress={() => setModalOpen(true)} style={styles.addRowBtn}>
              <MaterialIcons name="person-add" size={18} color={colors.onPrimary} />
              <Text style={styles.addRowBtnText}>Add staff member</Text>
            </Pressable>

            {staff.map((m) => (
              <View key={m.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>
                      {m.name.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.meta}>
                    <Text style={styles.name}>{m.name}</Text>
                    <Text style={styles.email}>{m.email}</Text>
                    <Text style={styles.hotel}>{m.hotel}</Text>
                  </View>
                  <Pressable onPress={() => handleRemove(m)} hitSlop={8}>
                    <MaterialIcons name="delete-outline" size={20} color={colors.error} />
                  </Pressable>
                </View>

                <View style={styles.cardFooter}>
                  <Pressable
                    onPress={() => handleCycleRole(m.id)}
                    style={styles.roleBadge}
                  >
                    <MaterialIcons name="swap-horiz" size={14} color={colors.primary} />
                    <Text style={styles.roleBadgeText}>{m.role.toUpperCase()}</Text>
                  </Pressable>
                  <Text style={styles.hintText}>Tap role to change</Text>
                </View>
              </View>
            ))}
          </>
        ) : (
          <>
            <View style={styles.summaryBanner}>
              <Text style={styles.summaryTitle}>Today&apos;s Attendance</Text>
              <Text style={styles.summaryMono}>
                {presentCount} present · {staff.length - presentCount} other
              </Text>
            </View>

            {staff.map((m) => (
              <View key={m.id} style={styles.card}>
                <View style={styles.attHeader}>
                  <View style={styles.meta}>
                    <Text style={styles.name}>{m.name}</Text>
                    <Text style={styles.hotel}>{m.role} · {m.hotel}</Text>
                  </View>
                </View>

                <View style={styles.attRow}>
                  {ATTENDANCE_OPTIONS.map((st) => {
                    const active = m.attendance === st;
                    return (
                      <Pressable
                        key={st}
                        onPress={() => handleSetAttendance(m.id, st)}
                        style={[
                          styles.attChip,
                          active && st === 'present' && { backgroundColor: colors.successContainer, borderColor: colors.success },
                          active && st === 'absent' && { backgroundColor: colors.errorContainer, borderColor: colors.error },
                          active && st === 'late' && { backgroundColor: colors.warningContainer, borderColor: colors.warning },
                          active && st === 'leave' && { backgroundColor: colors.infoContainer, borderColor: colors.info },
                        ]}
                      >
                        <Text
                          style={[
                            styles.attChipText,
                            active && st === 'present' && { color: colors.onSuccessContainer },
                            active && st === 'absent' && { color: colors.onErrorContainer },
                            active && st === 'late' && { color: colors.onWarningContainer },
                            active && st === 'leave' && { color: colors.onInfoContainer },
                          ]}
                        >
                          {st.charAt(0).toUpperCase() + st.slice(1)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))}
          </>
        )}
      </ScrollView>

      {/* Add Staff Modal */}
      <Modal
        visible={modalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setModalOpen(false)} />
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add staff member</Text>
              <Pressable onPress={() => setModalOpen(false)} hitSlop={8}>
                <MaterialIcons name="close" size={20} color={colors.onSurfaceVariant} />
              </Pressable>
            </View>
            <View style={styles.modalBody}>
              <View style={styles.field}>
                <Text style={styles.label}>Full name</Text>
                <TextInput
                  style={styles.input}
                  value={newName}
                  onChangeText={setNewName}
                  placeholder="e.g. Rohan Singh"
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Email</Text>
                <TextInput
                  style={styles.input}
                  value={newEmail}
                  onChangeText={setNewEmail}
                  placeholder="staff@hotel.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Role</Text>
                <View style={styles.roleWrap}>
                  {STAFF_ROLES.map((r) => (
                    <Pressable
                      key={r}
                      onPress={() => setNewRole(r)}
                      style={[
                        styles.roleOption,
                        newRole === r && styles.roleOptionActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.roleOptionText,
                          newRole === r && styles.roleOptionTextActive,
                        ]}
                      >
                        {r}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
              <Pressable onPress={handleAddStaff} style={styles.submitBtn}>
                <Text style={styles.submitBtnText}>Create staff</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceContainerLowest,
    borderBottomWidth: 1,
    borderBottomColor: colors.outlineVariant,
    padding: 8,
    gap: 8,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: radii.default,
    alignItems: 'center',
  },
  tabBtnActive: { backgroundColor: colors.primary },
  tabText: { ...typography.labelMd, color: colors.onSurfaceVariant },
  tabTextActive: { color: colors.onPrimary },
  container: { padding: 16, gap: 12, paddingBottom: 32 },
  addRowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 44,
    borderRadius: radii.default,
    backgroundColor: colors.primary,
  },
  addRowBtnText: { ...typography.labelLg, color: colors.onPrimary },
  card: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 14,
    gap: 10,
    ...shadows.card,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { ...typography.labelMd, color: colors.primary },
  meta: { flex: 1, gap: 1 },
  name: { ...typography.titleSm, color: colors.onSurface },
  email: { ...typography.monoSm, color: colors.onSurfaceVariant },
  hotel: { ...typography.labelSm, color: colors.onSurfaceVariant },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: colors.surfaceContainer,
    paddingTop: 10,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  roleBadgeText: { ...typography.monoSm, color: colors.primary },
  hintText: { ...typography.labelSm, color: colors.onSurfaceVariant },
  summaryBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: radii.default,
    backgroundColor: colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 12,
  },
  summaryTitle: { ...typography.titleSm, color: colors.onSurface },
  summaryMono: { ...typography.monoSm, color: colors.primary },
  attHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  attRow: { flexDirection: 'row', gap: 6 },
  attChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    alignItems: 'center',
    backgroundColor: colors.surfaceContainerLowest,
  },
  attChipText: { ...typography.labelSm, color: colors.onSurfaceVariant },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(31, 27, 23, 0.45)',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: {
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
  modalBody: { padding: 18, gap: 14 },
  field: { gap: 6 },
  label: { ...typography.labelMd, color: colors.onSurface },
  input: {
    minHeight: 42,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    paddingHorizontal: 12,
    ...typography.bodyMd,
    color: colors.onSurface,
  },
  roleWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  roleOption: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  roleOptionActive: { borderColor: colors.primary, backgroundColor: colors.primary },
  roleOptionText: { ...typography.labelSm, color: colors.onSurface, textTransform: 'capitalize' },
  roleOptionTextActive: { color: colors.onPrimary },
  submitBtn: {
    marginTop: 6,
    minHeight: 46,
    borderRadius: radii.default,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnText: { ...typography.labelLg, color: colors.onPrimary },
});
