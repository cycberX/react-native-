import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import {
  apiRegistry,
  getApiErrorMessage,
  type ApiCategory,
  type ApiMenuItem,
} from '../../api';
import { IosToggle } from '../../components/IosToggle';
import { MenuCategoryToggle } from '../../components/MenuCategoryToggle';
import { SkeletonBox } from '../../components/SkeletonLoader';
import { colors, radii, shadows, typography } from '../../theme/tokens';

interface ManagerMenuScreenProps {
  hotelId: string;
  onSwitchToCategories?: () => void;
}

export function ManagerMenuScreen({
  hotelId,
  onSwitchToCategories,
}: ManagerMenuScreenProps) {
  const [items, setItems] = useState<ApiMenuItem[]>([]);
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [dishName, setDishName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [prepTime, setPrepTime] = useState('15');
  const [price, setPrice] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [customizationsText, setCustomizationsText] = useState('');

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (!hotelId) {
        setLoading(false);
        return;
      }
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const [catRes, itemRes] = await Promise.all([
          apiRegistry.categories.list({ hotelId }),
          apiRegistry.menu.list({ hotelId, limit: 100 }),
        ]);
        const catList = catRes.data ?? [];
        setCategories(catList);
        setItems(itemRes.data?.items ?? []);
        if (catList.length > 0 && !categoryId) {
          setCategoryId(catList[0].id);
        }
      } catch (err) {
        setError(getApiErrorMessage(err, 'Failed to load menu.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [hotelId, categoryId]
  );

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  const filtered = items.filter((i) => {
    const matchesCat =
      selectedCategoryId === 'ALL' || i.categoryId === selectedCategoryId;
    const q = search.toLowerCase();
    const catName =
      i.categoryName ||
      categories.find((c) => c.id === i.categoryId)?.name ||
      '';
    const matchesSearch =
      i.dishName.toLowerCase().includes(q) || catName.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  const toggleAvailability = async (item: ApiMenuItem) => {
    const nextVal = !item.isAvailable;
    setItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, isAvailable: nextVal } : i))
    );
    try {
      await apiRegistry.menu.update(item.id, { hotelId, isAvailable: nextVal });
    } catch (err) {
      setItems((prev) =>
        prev.map((i) =>
          i.id === item.id ? { ...i, isAvailable: !nextVal } : i
        )
      );
      Alert.alert('Update failed', getApiErrorMessage(err, 'Could not update availability.'));
    }
  };

  const resetForm = () => {
    setDishName('');
    setCategoryId(categories[0]?.id || '');
    setDropdownOpen(false);
    setPrepTime('15');
    setPrice('');
    setImageUrl('');
    setCustomizationsText('');
  };

  const handleAddItem = async () => {
    if (!dishName.trim() || !Number(price)) {
      Alert.alert('Missing fields', 'Enter dish name and valid price.');
      return;
    }
    if (!categoryId) {
      Alert.alert('Category required', 'Please create a category first.');
      return;
    }
    const urls = imageUrl
      .split(',')
      .map((u) => u.trim())
      .filter((u) => /^https?:\/\//i.test(u));
    if (urls.length === 0) {
      Alert.alert('Image URL required', 'Enter at least one valid https:// image URL.');
      return;
    }

    const customizations = customizationsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    setSaving(true);
    try {
      const res = await apiRegistry.menu.create({
        hotelId,
        dishName: dishName.trim(),
        categoryId,
        price: Number(price),
        prepMin: Number(prepTime.replace(/\D/g, '')) || 15,
        imageUrls: urls,
        customizations,
        isAvailable: true,
      });
      setItems((prev) => [res.data, ...prev]);
      resetForm();
      setModalOpen(false);
    } catch (err) {
      Alert.alert('Create failed', getApiErrorMessage(err, 'Could not create menu item.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (item: ApiMenuItem) => {
    Alert.alert('Delete dish?', `Remove "${item.dishName}" from the menu?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiRegistry.menu.remove(item.id, hotelId);
            setItems((prev) => prev.filter((i) => i.id !== item.id));
          } catch (err) {
            Alert.alert('Delete failed', getApiErrorMessage(err, 'Could not delete dish.'));
          }
        },
      },
    ]);
  };

  const selectedCatLabel =
    categories.find((c) => c.id === categoryId)?.name || 'Select category';

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadData(true)}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      >
        <MenuCategoryToggle
          active="menu"
          onChange={(target) => {
            if (target === 'category') onSwitchToCategories?.();
          }}
        />

        <View style={styles.toolbar}>
          <View style={styles.searchBox}>
            <MaterialIcons name="search" size={18} color={colors.onSurfaceVariant} />
            <TextInput
              style={styles.searchInput}
              value={search}
              onChangeText={setSearch}
              placeholder="Search dishes..."
              placeholderTextColor="rgba(64, 73, 69, 0.6)"
            />
          </View>
          <Pressable
            onPress={() => {
              resetForm();
              setModalOpen(true);
            }}
            style={styles.addBtn}
          >
            <MaterialIcons name="add" size={20} color={colors.onPrimary} />
            <Text style={styles.addBtnText}>Add</Text>
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pillsRow}
          style={styles.pillsScroll}
        >
          <Pressable
            onPress={() => setSelectedCategoryId('ALL')}
            style={[styles.pill, selectedCategoryId === 'ALL' && styles.pillActive]}
          >
            <Text
              style={[
                styles.pillText,
                selectedCategoryId === 'ALL' && styles.pillTextActive,
              ]}
            >
              All
            </Text>
          </Pressable>
          {categories.map((cat) => {
            const active = selectedCategoryId === cat.id;
            return (
              <Pressable
                key={cat.id}
                onPress={() => setSelectedCategoryId(cat.id)}
                style={[styles.pill, active && styles.pillActive]}
              >
                <Text style={[styles.pillText, active && styles.pillTextActive]}>
                  {cat.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable onPress={() => void loadData(false)} hitSlop={6}>
              <Text style={styles.retryText}>Retry</Text>
            </Pressable>
          </View>
        ) : null}

        {loading && items.length === 0 ? (
          <View style={styles.listGap}>
            {[1, 2, 3].map((k) => (
              <View key={k} style={styles.card}>
                <View style={styles.top}>
                  <SkeletonBox width={68} height={68} borderRadius={radii.default} />
                  <View style={styles.info}>
                    <SkeletonBox width="70%" height={15} />
                    <SkeletonBox width="45%" height={12} />
                    <SkeletonBox width="28%" height={14} />
                  </View>
                </View>
              </View>
            ))}
          </View>
        ) : filtered.length === 0 ? (
          <View style={styles.emptyCard}>
            <MaterialIcons name="search-off" size={28} color={colors.outline} />
            <Text style={styles.emptyText}>No menu items match this filter.</Text>
          </View>
        ) : (
          filtered.map((item) => {
            const thumb = item.imageUrls?.[0] || '';
            const catLabel =
              item.categoryName ||
              categories.find((c) => c.id === item.categoryId)?.name ||
              'Menu';
            return (
              <View key={item.id} style={styles.card}>
                <View style={styles.top}>
                  {thumb ? (
                    <Image source={{ uri: thumb }} style={styles.dishImage} />
                  ) : (
                    <View style={styles.dishPlaceholder}>
                      <MaterialIcons name="restaurant" size={24} color={colors.outline} />
                    </View>
                  )}

                  <View style={styles.info}>
                    <Text style={styles.name}>{item.dishName}</Text>
                    <Text style={styles.meta}>
                      {catLabel} · {item.prepMin} mins
                    </Text>
                    <Text style={styles.price}>₹{item.price}</Text>
                  </View>

                  <Pressable onPress={() => handleDelete(item)} hitSlop={8}>
                    <MaterialIcons name="delete-outline" size={20} color={colors.error} />
                  </Pressable>
                </View>

                {item.customizations && item.customizations.length > 0 ? (
                  <View style={styles.chipsRow}>
                    {item.customizations.map((c) => (
                      <View key={c} style={styles.customChip}>
                        <Text style={styles.customChipText}>{c}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}

                <View style={styles.footer}>
                  <Text style={[styles.avail, !item.isAvailable && { color: colors.error }]}>
                    {item.isAvailable ? 'Available' : 'Sold out'}
                  </Text>
                  <IosToggle
                    value={item.isAvailable}
                    onValueChange={() => void toggleAvailability(item)}
                    accessibilityLabel={`Toggle availability for ${item.dishName}`}
                  />
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      <Modal visible={modalOpen} transparent animationType="fade" onRequestClose={() => setModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setModalOpen(false)} />
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Create menu item</Text>
              <Pressable onPress={() => setModalOpen(false)} hitSlop={8}>
                <MaterialIcons name="close" size={20} color={colors.onSurfaceVariant} />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
              <View style={styles.field}>
                <Text style={styles.label}>Dish name</Text>
                <TextInput
                  style={styles.input}
                  value={dishName}
                  onChangeText={setDishName}
                  placeholder="e.g. Paneer Tikka"
                  placeholderTextColor="rgba(64, 73, 69, 0.6)"
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Category</Text>
                <Pressable
                  onPress={() => setDropdownOpen((prev) => !prev)}
                  style={styles.dropdownTrigger}
                >
                  <Text style={styles.dropdownText}>{selectedCatLabel}</Text>
                  <MaterialIcons
                    name={dropdownOpen ? 'expand-less' : 'expand-more'}
                    size={20}
                    color={colors.onSurfaceVariant}
                  />
                </Pressable>
                {dropdownOpen ? (
                  <View style={styles.dropdownList}>
                    {categories.map((opt) => (
                      <Pressable
                        key={opt.id}
                        onPress={() => {
                          setCategoryId(opt.id);
                          setDropdownOpen(false);
                        }}
                        style={[
                          styles.dropdownItem,
                          opt.id === categoryId && styles.dropdownItemActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.dropdownItemText,
                            opt.id === categoryId && styles.dropdownItemTextActive,
                          ]}
                        >
                          {opt.name}
                        </Text>
                        {opt.id === categoryId ? (
                          <MaterialIcons name="check" size={16} color={colors.primary} />
                        ) : null}
                      </Pressable>
                    ))}
                  </View>
                ) : null}
              </View>

              <View style={styles.row2}>
                <View style={[styles.field, styles.flex1]}>
                  <Text style={styles.label}>Prep time (mins)</Text>
                  <TextInput
                    style={styles.input}
                    value={prepTime}
                    onChangeText={(t) => setPrepTime(t.replace(/\D/g, ''))}
                    placeholder="15"
                    keyboardType="number-pad"
                  />
                </View>
                <View style={[styles.field, styles.flex1]}>
                  <Text style={styles.label}>Price (₹)</Text>
                  <TextInput
                    style={styles.input}
                    value={price}
                    onChangeText={(t) => setPrice(t.replace(/[^\d.]/g, ''))}
                    placeholder="380"
                    keyboardType="decimal-pad"
                  />
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Image URL(s) (comma-separated)</Text>
                <TextInput
                  style={styles.input}
                  value={imageUrl}
                  onChangeText={setImageUrl}
                  placeholder="https://example.com/dish.jpg"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                {imageUrl.trim().startsWith('http') ? (
                  <Image
                    source={{ uri: imageUrl.split(',')[0].trim() }}
                    style={styles.previewImg}
                  />
                ) : null}
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Customizations (comma-separated)</Text>
                <TextInput
                  style={styles.input}
                  value={customizationsText}
                  onChangeText={setCustomizationsText}
                  placeholder="Extra cheese, Less spicy, Jain"
                />
              </View>

              <Pressable
                onPress={() => void handleAddItem()}
                disabled={saving}
                style={[styles.submitBtn, saving && { opacity: 0.7 }]}
              >
                {saving ? (
                  <ActivityIndicator size="small" color={colors.onPrimary} />
                ) : (
                  <Text style={styles.submitBtnText}>Save menu item</Text>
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
  toolbar: { flexDirection: 'row', gap: 10 },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    paddingHorizontal: 12,
  },
  searchInput: { flex: 1, ...typography.bodyMd, color: colors.onSurface },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 44,
    borderRadius: radii.default,
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
  },
  addBtnText: { ...typography.labelLg, color: colors.onPrimary },
  pillsScroll: { flexGrow: 0 },
  pillsRow: { gap: 8, paddingVertical: 2 },
  pill: {
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  pillActive: { borderColor: colors.primary, backgroundColor: colors.primary },
  pillText: { ...typography.labelSm, color: colors.onSurfaceVariant },
  pillTextActive: { color: colors.onPrimary },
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
  emptyText: { ...typography.bodySm, color: colors.onSurfaceVariant },
  card: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 12,
    gap: 10,
    ...shadows.card,
  },
  top: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  dishImage: { width: 68, height: 68, borderRadius: radii.default, backgroundColor: colors.surfaceContainer },
  dishPlaceholder: {
    width: 68,
    height: 68,
    borderRadius: radii.default,
    backgroundColor: colors.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { flex: 1, gap: 3 },
  name: { ...typography.titleSm, color: colors.onSurface },
  meta: { ...typography.labelSm, color: colors.onSurfaceVariant },
  price: { ...typography.monoMd, color: colors.primary },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  customChip: {
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceContainerLow,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  customChipText: { ...typography.labelSm, fontSize: 11, color: colors.onSurfaceVariant },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: colors.surfaceContainer,
    paddingTop: 8,
  },
  avail: { ...typography.labelSm, color: colors.success },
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
  field: { gap: 5 },
  row2: { flexDirection: 'row', gap: 10 },
  flex1: { flex: 1 },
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
  previewImg: {
    marginTop: 6,
    width: '100%',
    height: 110,
    borderRadius: radii.default,
    backgroundColor: colors.surfaceContainer,
  },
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
