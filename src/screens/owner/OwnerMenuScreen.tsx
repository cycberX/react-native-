import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { colors, radii, shadows, typography } from '../../theme/tokens';

interface Category {
  id: string;
  name: string;
  slug: string;
  itemCount: number;
}

interface MenuItem {
  id: string;
  name: string;
  category: string;
  price: number;
  isVeg: boolean;
  available: boolean;
}

const INITIAL_CATEGORIES: Category[] = [
  { id: 'c1', name: 'Starters', slug: 'starters', itemCount: 2 },
  { id: 'c2', name: 'Main Course', slug: 'main-course', itemCount: 2 },
  { id: 'c3', name: 'Beverages', slug: 'beverages', itemCount: 1 },
];

const INITIAL_ITEMS: MenuItem[] = [
  { id: 'm1', name: 'Truffle Mushroom Bruschetta', category: 'Starters', price: 420, isVeg: true, available: true },
  { id: 'm2', name: 'Smoked Chicken Skewers', category: 'Starters', price: 540, isVeg: false, available: true },
  { id: 'm3', name: 'Dal Makhani Reserve', category: 'Main Course', price: 480, isVeg: true, available: true },
  { id: 'm4', name: 'Herb Crusted Salmon', category: 'Main Course', price: 960, isVeg: false, available: false },
  { id: 'm5', name: 'Botanical Iced Tea', category: 'Beverages', price: 240, isVeg: true, available: true },
];

export function OwnerMenuScreen() {
  const [tab, setTab] = useState<'items' | 'categories'>('items');
  const [search, setSearch] = useState('');
  const [items, setItems] = useState<MenuItem[]>(INITIAL_ITEMS);
  const [categories, setCategories] = useState<Category[]>(INITIAL_CATEGORIES);
  const [newCatName, setNewCatName] = useState('');

  const filteredItems = items.filter(
    (i) =>
      i.name.toLowerCase().includes(search.toLowerCase()) ||
      i.category.toLowerCase().includes(search.toLowerCase())
  );

  const toggleAvailability = (id: string) => {
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, available: !i.available } : i))
    );
  };

  const handleAddCategory = () => {
    const trimmed = newCatName.trim();
    if (!trimmed) return;
    setCategories((prev) => [
      ...prev,
      {
        id: `c_${Date.now()}`,
        name: trimmed,
        slug: trimmed.toLowerCase().replace(/\s+/g, '-'),
        itemCount: 0,
      },
    ]);
    setNewCatName('');
  };

  const handleDeleteCategory = (cat: Category) => {
    if (cat.itemCount > 0) {
      Alert.alert('Cannot delete', 'Only empty categories can be deleted.');
      return;
    }
    setCategories((prev) => prev.filter((c) => c.id !== cat.id));
  };

  return (
    <View style={styles.screen}>
      <View style={styles.tabBar}>
        <Pressable
          onPress={() => setTab('items')}
          style={[styles.tabBtn, tab === 'items' && styles.tabBtnActive]}
        >
          <Text style={[styles.tabText, tab === 'items' && styles.tabTextActive]}>
            Menu Items ({items.length})
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setTab('categories')}
          style={[styles.tabBtn, tab === 'categories' && styles.tabBtnActive]}
        >
          <Text style={[styles.tabText, tab === 'categories' && styles.tabTextActive]}>
            Categories ({categories.length})
          </Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {tab === 'items' ? (
          <>
            <View style={styles.searchBox}>
              <MaterialIcons name="search" size={18} color={colors.onSurfaceVariant} />
              <TextInput
                style={styles.searchInput}
                value={search}
                onChangeText={setSearch}
                placeholder="Search menu items..."
                placeholderTextColor="rgba(64, 73, 69, 0.6)"
              />
            </View>

            {filteredItems.map((item) => (
              <View key={item.id} style={styles.card}>
                <View style={styles.itemTop}>
                  <View style={styles.itemInfo}>
                    <View style={styles.itemTitleRow}>
                      <View
                        style={[
                          styles.vegDot,
                          { borderColor: item.isVeg ? colors.success : colors.error },
                        ]}
                      >
                        <View
                          style={[
                            styles.vegInner,
                            { backgroundColor: item.isVeg ? colors.success : colors.error },
                          ]}
                        />
                      </View>
                      <Text style={styles.itemName}>{item.name}</Text>
                    </View>
                    <Text style={styles.itemCategory}>{item.category}</Text>
                  </View>
                  <Text style={styles.priceMono}>₹{item.price.toFixed(0)}</Text>
                </View>

                <View style={styles.itemFooter}>
                  <Text style={[styles.availLabel, !item.available && { color: colors.error }]}>
                    {item.available ? 'Available' : 'Sold out'}
                  </Text>
                  <Switch
                    value={item.available}
                    onValueChange={() => toggleAvailability(item.id)}
                    trackColor={{ false: colors.surfaceDim, true: colors.primaryContainer }}
                    thumbColor={item.available ? colors.primary : colors.outline}
                  />
                </View>
              </View>
            ))}
          </>
        ) : (
          <>
            <View style={styles.addCatRow}>
              <TextInput
                style={styles.addCatInput}
                value={newCatName}
                onChangeText={setNewCatName}
                placeholder="New category name..."
                placeholderTextColor="rgba(64, 73, 69, 0.6)"
              />
              <Pressable onPress={handleAddCategory} style={styles.addCatBtn}>
                <MaterialIcons name="add" size={20} color={colors.onPrimary} />
              </Pressable>
            </View>

            {categories.map((cat) => (
              <View key={cat.id} style={styles.card}>
                <View style={styles.catRow}>
                  <View style={styles.itemInfo}>
                    <Text style={styles.itemName}>{cat.name}</Text>
                    <Text style={styles.slugMono}>/{cat.slug}</Text>
                  </View>
                  <View style={styles.countBadge}>
                    <Text style={styles.countBadgeText}>{cat.itemCount} items</Text>
                  </View>
                  <Pressable onPress={() => handleDeleteCategory(cat)} hitSlop={8}>
                    <MaterialIcons
                      name="delete-outline"
                      size={20}
                      color={cat.itemCount === 0 ? colors.error : colors.outline}
                    />
                  </Pressable>
                </View>
              </View>
            ))}
          </>
        )}
      </ScrollView>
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
  tabBtn: { flex: 1, paddingVertical: 9, borderRadius: radii.default, alignItems: 'center' },
  tabBtnActive: { backgroundColor: colors.primary },
  tabText: { ...typography.labelMd, color: colors.onSurfaceVariant },
  tabTextActive: { color: colors.onPrimary },
  container: { padding: 16, gap: 12, paddingBottom: 32 },
  searchBox: {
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
  searchInput: { flex: 1, ...typography.bodyMd, color: colors.onSurface, paddingVertical: 8 },
  card: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 14,
    gap: 10,
    ...shadows.card,
  },
  itemTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 },
  itemInfo: { flex: 1, gap: 3 },
  itemTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  vegDot: {
    width: 14,
    height: 14,
    borderRadius: 2,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vegInner: { width: 6, height: 6, borderRadius: 3 },
  itemName: { ...typography.titleSm, color: colors.onSurface, flex: 1 },
  itemCategory: { ...typography.labelSm, color: colors.onSurfaceVariant },
  priceMono: { ...typography.monoMd, color: colors.primary, fontVariant: ['tabular-nums'] },
  itemFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: colors.surfaceContainer,
    paddingTop: 8,
  },
  availLabel: { ...typography.labelSm, color: colors.success },
  addCatRow: { flexDirection: 'row', gap: 10 },
  addCatInput: {
    flex: 1,
    minHeight: 44,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    paddingHorizontal: 12,
    ...typography.bodyMd,
    color: colors.onSurface,
  },
  addCatBtn: {
    width: 44,
    minHeight: 44,
    borderRadius: radii.default,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  slugMono: { ...typography.monoSm, color: colors.onSurfaceVariant },
  countBadge: {
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceContainerLow,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  countBadgeText: { ...typography.labelSm, color: colors.onSurface },
});
