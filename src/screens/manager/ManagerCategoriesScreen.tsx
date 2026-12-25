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

import { apiRegistry, getApiErrorMessage, type ApiCategory } from '../../api';
import { MenuCategoryToggle } from '../../components/MenuCategoryToggle';
import { SkeletonBox } from '../../components/SkeletonLoader';
import { colors, radii, shadows, typography } from '../../theme/tokens';

interface ManagerCategoriesScreenProps {
  hotelId: string;
  onSwitchToMenu?: () => void;
}

export function ManagerCategoriesScreen({
  hotelId,
  onSwitchToMenu,
}: ManagerCategoriesScreenProps) {
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [saving, setSaving] = useState(false);

  const loadCategories = useCallback(
    async (isRefresh = false) => {
      if (!hotelId) {
        setLoading(false);
        return;
      }
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const res = await apiRegistry.categories.list({ hotelId });
        setCategories(res.data ?? []);
      } catch (err) {
        setError(getApiErrorMessage(err, 'Failed to load categories.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [hotelId]
  );

  useEffect(() => {
    void loadCategories(false);
  }, [loadCategories]);

  const openCreateModal = () => {
    setEditingId(null);
    setCatName('');
    setModalOpen(true);
  };

  const openEditModal = (cat: ApiCategory) => {
    setEditingId(cat.id);
    setCatName(cat.name);
    setModalOpen(true);
  };

  const handleSave = async () => {
    const trimmed = catName.trim();
    if (!trimmed) {
      Alert.alert('Required', 'Please enter a category name.');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        const res = await apiRegistry.categories.update(editingId, {
          hotelId,
          name: trimmed,
        });
        setCategories((prev) =>
          prev.map((c) => (c.id === editingId ? res.data : c))
        );
      } else {
        const res = await apiRegistry.categories.create({
          hotelId,
          name: trimmed,
        });
        setCategories((prev) => [res.data, ...prev]);
      }
      setModalOpen(false);
      setCatName('');
      setEditingId(null);
    } catch (err) {
      Alert.alert('Save failed', getApiErrorMessage(err, 'Could not save category.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (cat: ApiCategory) => {
    Alert.alert(
      'Delete category?',
      `Are you sure you want to delete "${cat.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await apiRegistry.categories.remove(cat.id, hotelId);
              setCategories((prev) => prev.filter((c) => c.id !== cat.id));
            } catch (err) {
              Alert.alert('Delete failed', getApiErrorMessage(err, 'Only empty categories can be deleted.'));
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadCategories(true)}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      >
        <MenuCategoryToggle
          active="category"
          onChange={(target) => {
            if (target === 'menu') onSwitchToMenu?.();
          }}
        />

        <Pressable
          onPress={openCreateModal}
          style={({ pressed }) => [styles.createBtn, pressed && styles.createBtnPressed]}
        >
          <MaterialIcons name="add" size={20} color={colors.onPrimary} />
          <Text style={styles.createBtnText}>New category</Text>
        </Pressable>

        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable onPress={() => void loadCategories(false)} hitSlop={6}>
              <Text style={styles.retryText}>Retry</Text>
            </Pressable>
          </View>
        ) : null}

        {loading && categories.length === 0 ? (
          <View style={styles.list}>
            {[1, 2, 3].map((k) => (
              <View key={k} style={styles.card}>
                <View style={styles.info}>
                  <SkeletonBox width="52%" height={16} />
                  <SkeletonBox width="24%" height={12} />
                </View>
                <SkeletonBox width={34} height={34} borderRadius={radii.default} />
                <SkeletonBox width={34} height={34} borderRadius={radii.default} />
              </View>
            ))}
          </View>
        ) : categories.length === 0 ? (
          <View style={styles.emptyCard}>
            <MaterialIcons name="category" size={28} color={colors.outline} />
            <Text style={styles.emptyText}>No categories yet. Create your first one.</Text>
          </View>
        ) : (
          <View style={styles.list}>
            {categories.map((cat) => (
              <View key={cat.id} style={styles.card}>
                <View style={styles.info}>
                  <Text style={styles.name}>{cat.name}</Text>
                  <Text style={styles.countText}>
                    {cat.itemCount} {cat.itemCount === 1 ? 'item' : 'items'}
                  </Text>
                </View>

                <View style={styles.actions}>
                  <Pressable
                    onPress={() => openEditModal(cat)}
                    style={styles.editBtn}
                    hitSlop={6}
                    accessibilityLabel={`Edit ${cat.name}`}
                  >
                    <MaterialIcons name="edit" size={18} color={colors.primary} />
                  </Pressable>
                  <Pressable
                    onPress={() => handleDelete(cat)}
                    style={styles.deleteBtn}
                    hitSlop={6}
                    accessibilityLabel={`Delete ${cat.name}`}
                  >
                    <MaterialIcons name="delete-outline" size={18} color={colors.error} />
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <Modal visible={modalOpen} transparent animationType="fade" onRequestClose={() => setModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setModalOpen(false)} />
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingId ? 'Edit category' : 'Create category'}
              </Text>
              <Pressable onPress={() => setModalOpen(false)} hitSlop={8}>
                <MaterialIcons name="close" size={20} color={colors.onSurfaceVariant} />
              </Pressable>
            </View>
            <View style={styles.modalBody}>
              <View style={styles.field}>
                <Text style={styles.label}>Category name</Text>
                <TextInput
                  style={styles.input}
                  value={catName}
                  onChangeText={setCatName}
                  placeholder="e.g. Desserts"
                  placeholderTextColor="rgba(64, 73, 69, 0.6)"
                  autoFocus
                />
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
                    {editingId ? 'Update category' : 'Save category'}
                  </Text>
                )}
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
  container: { padding: 16, gap: 14, paddingBottom: 108 },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 46,
    borderRadius: radii.default,
    backgroundColor: colors.primary,
    ...shadows.card,
  },
  createBtnPressed: { backgroundColor: colors.primaryContainer },
  createBtnText: { ...typography.labelLg, color: colors.onPrimary },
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
  list: { gap: 10 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 14,
    ...shadows.card,
  },
  info: { flex: 1, gap: 3 },
  name: { ...typography.titleSm, color: colors.onSurface },
  countText: { ...typography.monoSm, color: colors.onSurfaceVariant },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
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
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(31, 27, 23, 0.45)', justifyContent: 'center', padding: 16 },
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
    minHeight: 44,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    paddingHorizontal: 12,
    ...typography.bodyMd,
    color: colors.onSurface,
  },
  submitBtn: {
    minHeight: 46,
    borderRadius: radii.default,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnText: { ...typography.labelLg, color: colors.onPrimary },
});
