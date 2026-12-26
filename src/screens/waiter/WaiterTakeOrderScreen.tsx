import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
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
  type ApiCategory,
  type ApiMenuItem,
} from '../../api';
import { SkeletonBox } from '../../components/SkeletonLoader';
import { useAppData } from '../../context/AppDataContext';
import { useRealtime } from '../../context/RealtimeContext';
import { normalizeTableCode } from '../../lib/guestSessionStorage';
import { colors, fonts, radii, shadows, spacing } from '../../theme/tokens';

interface WaiterTakeOrderScreenProps {
  hotelId: string;
  hotelSlug?: string;
  tableCode: string;
  onBack: () => void;
  onOrderPlaced: () => void;
}

export function WaiterTakeOrderScreen({
  hotelId,
  hotelSlug,
  tableCode,
  onBack,
  onOrderPlaced,
}: WaiterTakeOrderScreenProps) {
  const { updateTableStatus } = useAppData();
  const { ensureGuestSession, placeGuestOrder } = useRealtime();

  const [items, setItems] = useState<ApiMenuItem[]>([]);
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [orderNotes, setOrderNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadMenu = useCallback(
    async (isRefresh = false) => {
      if (!hotelId) {
        setLoading(false);
        return;
      }
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const [menuRes, catRes] = await Promise.all([
          apiRegistry.menu.list({ hotelId }),
          apiRegistry.categories.list({ hotelId }),
        ]);
        setItems(menuRes.data?.items ?? []);
        setCategories(catRes.data ?? []);
      } catch (err) {
        setError(getApiErrorMessage(err, 'Failed to load menu items.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [hotelId]
  );

  useEffect(() => {
    void loadMenu(false);
  }, [loadMenu]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (!item.isAvailable) return false;
      if (selectedCategoryId !== 'all' && item.categoryId !== selectedCategoryId) {
        return false;
      }
      if (!q) return true;
      return item.dishName.toLowerCase().includes(q);
    });
  }, [items, search, selectedCategoryId]);

  const updateQty = (itemId: string, delta: number) => {
    setCart((prev) => {
      const nextQty = (prev[itemId] || 0) + delta;
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      }
      return { ...prev, [itemId]: nextQty };
    });
  };

  const cartSummary = useMemo(() => {
    let count = 0;
    let total = 0;
    for (const [id, qty] of Object.entries(cart)) {
      const item = items.find((m) => m.id === id);
      if (item && qty > 0) {
        count += qty;
        total += item.price * qty;
      }
    }
    return { count, total };
  }, [cart, items]);

  const handlePlaceOrder = async () => {
    if (cartSummary.count === 0) return;
    if (!hotelId && !hotelSlug) {
      Alert.alert('Missing hotel', 'Hotel context is not ready yet.');
      return;
    }

    setSubmitting(true);
    try {
      const session = await ensureGuestSession({
        hotelId: hotelId || undefined,
        hotelSlug: hotelSlug || undefined,
        tableNo: tableCode,
      });

      const orderItems = Object.entries(cart)
        .filter(([, qty]) => qty > 0)
        .map(([menuItemId, quantity]) => ({
          menuItemId,
          quantity,
        }));

      await placeGuestOrder(session.session.sessionId, {
        items: orderItems,
        notes: orderNotes.trim() || undefined,
      });

      Alert.alert(
        'Order placed',
        `${cartSummary.count} item(s) sent to the kitchen for Table ${tableCode}.`,
        [{ text: 'View Live Orders', onPress: onOrderPlaced }]
      );
      setCart({});
      setOrderNotes('');
    } catch (err) {
      Alert.alert('Order failed', getApiErrorMessage(err, 'Could not place order.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: cartSummary.count > 0 ? 190 : 112 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadMenu(true)}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* Locked Table Banner */}
        <View style={styles.tableBanner}>
          <Pressable onPress={onBack} style={styles.backBtn}>
            <MaterialIcons name="arrow-back" size={20} color={colors.primary} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.tableEyebrow}>TAKING ORDER FOR</Text>
            <Text style={styles.tableTitle}>Table {tableCode}</Text>
          </View>
          <View style={styles.lockedBadge}>
            <MaterialIcons name="lock-outline" size={14} color={colors.primary} />
            <Text style={styles.lockedText}>Locked</Text>
          </View>
        </View>

        {/* Search Input */}
        <View style={styles.searchWrap}>
          <MaterialIcons name="search" size={20} color={colors.outline} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search dishes..."
            placeholderTextColor={colors.outline}
            style={styles.searchInput}
          />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch('')}>
              <MaterialIcons name="close" size={18} color={colors.outline} />
            </Pressable>
          )}
        </View>

        {/* Category Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryRow}
        >
          <Pressable
            onPress={() => setSelectedCategoryId('all')}
            style={[
              styles.catPill,
              selectedCategoryId === 'all' && styles.catPillActive,
            ]}
          >
            <Text
              style={[
                styles.catPillText,
                selectedCategoryId === 'all' && styles.catPillTextActive,
              ]}
            >
              All Dishes
            </Text>
          </Pressable>
          {categories.map((cat) => {
            const active = selectedCategoryId === cat.id;
            return (
              <Pressable
                key={cat.id}
                onPress={() => setSelectedCategoryId(cat.id)}
                style={[styles.catPill, active && styles.catPillActive]}
              >
                <Text style={[styles.catPillText, active && styles.catPillTextActive]}>
                  {cat.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {error && (
          <View style={styles.errorBox}>
            <MaterialIcons name="error-outline" size={18} color={colors.error} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {/* Menu List */}
        {loading ? (
          <View style={styles.list}>
            {[0, 1, 2, 3, 4].map((idx) => (
              <View key={idx} style={styles.dishCard}>
                <SkeletonBox width={64} height={64} borderRadius={radii.default} />
                <View style={{ flex: 1, gap: 8 }}>
                  <SkeletonBox width="70%" height={16} />
                  <SkeletonBox width="40%" height={13} />
                </View>
                <SkeletonBox width={76} height={34} borderRadius={radii.default} />
              </View>
            ))}
          </View>
        ) : filteredItems.length === 0 ? (
          <View style={styles.emptyCard}>
            <MaterialIcons name="restaurant-menu" size={32} color={colors.outline} />
            <Text style={styles.emptyTitle}>No dishes found</Text>
            <Text style={styles.emptySub}>
              Try changing your search or category filter.
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            {filteredItems.map((item) => {
              const qty = cart[item.id] || 0;
              const thumb = item.imageUrls?.[0];
              return (
                <View key={item.id} style={styles.dishCard}>
                  {thumb ? (
                    <Image source={{ uri: thumb }} style={styles.dishImage} />
                  ) : (
                    <View style={styles.dishImageFallback}>
                      <MaterialIcons
                        name="restaurant"
                        size={24}
                        color={colors.onSurfaceVariant}
                      />
                    </View>
                  )}

                  <View style={styles.dishBody}>
                    <Text style={styles.dishName} numberOfLines={2}>
                      {item.dishName}
                    </Text>
                    <View style={styles.dishMetaRow}>
                      <Text style={styles.dishPrice}>₹{item.price.toFixed(0)}</Text>
                      {item.prepMin > 0 && (
                        <Text style={styles.dishPrep}>
                          · {item.prepMin} min
                        </Text>
                      )}
                    </View>
                  </View>

                  {qty === 0 ? (
                    <Pressable
                      onPress={() => updateQty(item.id, 1)}
                      style={({ pressed }) => [
                        styles.addBtn,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={styles.addBtnText}>Add</Text>
                    </Pressable>
                  ) : (
                    <View style={styles.stepper}>
                      <Pressable
                        onPress={() => updateQty(item.id, -1)}
                        style={styles.stepBtn}
                      >
                        <MaterialIcons name="remove" size={16} color={colors.onPrimary} />
                      </Pressable>
                      <Text style={styles.stepQty}>{qty}</Text>
                      <Pressable
                        onPress={() => updateQty(item.id, 1)}
                        style={styles.stepBtn}
                      >
                        <MaterialIcons name="add" size={16} color={colors.onPrimary} />
                      </Pressable>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}

        {/* Kitchen Notes */}
        {cartSummary.count > 0 && (
          <View style={styles.notesCard}>
            <Text style={styles.notesLabel}>Order Note (optional)</Text>
            <TextInput
              value={orderNotes}
              onChangeText={setOrderNotes}
              placeholder="e.g. Less spicy, serve starters first..."
              placeholderTextColor={colors.outline}
              style={styles.notesInput}
              multiline
            />
          </View>
        )}
      </ScrollView>

      {/* Sticky Order Summary Bar (positioned cleanly above floating glass nav) */}
      {cartSummary.count > 0 && (
        <View style={styles.checkoutBar}>
          <View>
            <Text style={styles.checkoutCount}>
              {cartSummary.count} item{cartSummary.count === 1 ? '' : 's'} · {tableCode}
            </Text>
            <Text style={styles.checkoutTotal}>₹{cartSummary.total.toFixed(0)}</Text>
          </View>
          <Pressable
            disabled={submitting}
            onPress={() => void handlePlaceOrder()}
            style={({ pressed }) => [
              styles.placeBtn,
              (pressed || submitting) && styles.pressed,
            ]}
          >
            {submitting ? (
              <ActivityIndicator size="small" color={colors.onPrimary} />
            ) : (
              <>
                <Text style={styles.placeBtnText}>Place Order</Text>
                <MaterialIcons name="arrow-forward" size={18} color={colors.onPrimary} />
              </>
            )}
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  container: {
    flex: 1,
  },
  content: {
    padding: spacing.gutterLg,
    gap: spacing.gutterMd,
  },
  tableBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surfaceVariant,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.default,
    backgroundColor: colors.surfaceContainerLowest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tableEyebrow: {
    fontFamily: fonts.monoMedium,
    fontSize: 10,
    color: colors.primary,
    letterSpacing: 0.6,
  },
  tableTitle: {
    fontFamily: fonts.headline,
    fontSize: 20,
    color: colors.onSurface,
  },
  lockedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surfaceContainerLowest,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.full,
  },
  lockedText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 11,
    color: colors.primary,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    paddingHorizontal: 12,
    height: 46,
  },
  searchInput: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.onSurface,
  },
  categoryRow: {
    gap: 8,
    paddingVertical: 2,
  },
  catPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  catPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  catPillText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
    color: colors.onSurface,
  },
  catPillTextActive: {
    color: colors.onPrimary,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.errorContainer,
    borderRadius: radii.default,
    padding: 12,
  },
  errorText: {
    flex: 1,
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
    color: colors.onErrorContainer,
  },
  list: {
    gap: 10,
  },
  dishCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 12,
    ...shadows.card,
  },
  dishImage: {
    width: 60,
    height: 60,
    borderRadius: radii.default,
    backgroundColor: colors.surfaceContainer,
  },
  dishImageFallback: {
    width: 60,
    height: 60,
    borderRadius: radii.default,
    backgroundColor: colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dishBody: {
    flex: 1,
    gap: 4,
  },
  dishName: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.onSurface,
  },
  dishMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dishPrice: {
    fontFamily: fonts.monoMedium,
    fontSize: 13,
    color: colors.primary,
  },
  dishPrep: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  addBtn: {
    backgroundColor: colors.surfaceVariant,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radii.default,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  addBtnText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    color: colors.primary,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: radii.default,
    paddingHorizontal: 4,
    paddingVertical: 4,
    gap: 8,
  },
  stepBtn: {
    width: 26,
    height: 26,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primaryContainer,
  },
  stepQty: {
    fontFamily: fonts.monoMedium,
    fontSize: 13,
    color: colors.onPrimary,
    minWidth: 16,
    textAlign: 'center',
  },
  notesCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 14,
    gap: 6,
  },
  notesLabel: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    color: colors.onSurface,
  },
  notesInput: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.onSurface,
    minHeight: 44,
    textAlignVertical: 'top',
  },
  emptyCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 28,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 15,
    color: colors.onSurface,
  },
  emptySub: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.onSurfaceVariant,
  },
  checkoutBar: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 92,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    paddingHorizontal: 16,
    paddingVertical: 12,
    ...shadows.overlay,
  },
  checkoutCount: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    color: colors.inversePrimary,
  },
  checkoutTotal: {
    fontFamily: fonts.headline,
    fontSize: 20,
    color: colors.onPrimary,
  },
  placeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.secondary,
    borderRadius: radii.default,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  placeBtnText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.onSecondary,
  },
  pressed: {
    opacity: 0.85,
  },
});
