import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { apiRegistry, getApiErrorMessage, type ApiMenuItem } from '../../api';
import { SkeletonBox } from '../../components/SkeletonLoader';
import { useRealtime } from '../../context/RealtimeContext';
import { normalizeTableCode } from '../../lib/guestSessionStorage';
import { BillRecord, BillStatus } from '../../types/bills';
import { colors, radii, shadows, typography } from '../../theme/tokens';

interface ManagerCreateBillScreenProps {
  hotelId: string;
  totalTables: number;
  totalRooms: number;
  onCreateBill: (bill: BillRecord) => void;
  onCancel: () => void;
}

type OrderSource = 'walk_in' | 'parcel' | 'table' | 'room';

const TAX_OPTIONS = [0, 5, 12, 18];

export function ManagerCreateBillScreen({
  hotelId,
  totalTables,
  totalRooms,
  onCreateBill,
  onCancel,
}: ManagerCreateBillScreenProps) {
  const {
    guestSessions,
    liveTableStatusMap,
    refreshGuestSessions,
    updateGuestPaymentStatus,
  } = useRealtime();
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState<'source' | 'items'>('source');
  const [source, setSource] = useState<OrderSource>('table');
  const [selectedLabel, setSelectedLabel] = useState<string>('');
  const [targetSearch, setTargetSearch] = useState('');

  const [menuItems, setMenuItems] = useState<ApiMenuItem[]>([]);
  const [menuLoading, setMenuLoading] = useState(false);
  const [menuSearch, setMenuSearch] = useState('');
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [taxPercent, setTaxPercent] = useState<number>(5);
  const [status, setStatus] = useState<BillStatus>('Pending');

  // Custom charge / discount adjustment for custom bills
  const [adjKind, setAdjKind] = useState<'charge' | 'discount'>('discount');
  const [adjValueType, setAdjValueType] = useState<'fixed' | 'percentage'>('fixed');
  const [adjLabel, setAdjLabel] = useState('');
  const [adjValue, setAdjValue] = useState('');
  const [customAdjustments, setCustomAdjustments] = useState<
    Array<{
      adjustmentId: string;
      kind: 'charge' | 'discount';
      label: string;
      valueType: 'fixed' | 'percentage';
      value: number;
    }>
  >([]);

  const stepAnim = useRef(new Animated.Value(1)).current;

  const animateStep = (next: 'source' | 'items') => {
    stepAnim.setValue(0);
    setStep(next);
    Animated.timing(stepAnim, {
      toValue: 1,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  };

  const loadMenu = useCallback(async () => {
    if (!hotelId) return;
    setMenuLoading(true);
    try {
      const res = await apiRegistry.menu.list({ hotelId, limit: 100 });
      setMenuItems(res.data?.items ?? []);
    } catch (err) {
      Alert.alert('Menu load failed', getApiErrorMessage(err, 'Could not load menu items.'));
    } finally {
      setMenuLoading(false);
    }
  }, [hotelId]);

  useEffect(() => {
    void loadMenu();
  }, [loadMenu]);

  const occupiedSet = useMemo(() => {
    const set = new Set<string>();
    for (const s of guestSessions) {
      if (s.sessionStatus !== 'active') continue;
      if (hotelId && s.hotelId && s.hotelId !== hotelId) continue;
      const raw = (s.tableNo || '').trim().toUpperCase();
      if (!raw) continue;
      set.add(raw);
      const norm = normalizeTableCode(raw);
      if (norm) set.add(norm);
    }
    return set;
  }, [guestSessions, hotelId]);

  const isTargetOccupied = useCallback(
    (targetId: string) => {
      const upper = targetId.trim().toUpperCase();
      if (occupiedSet.has(upper)) return true;
      const norm = normalizeTableCode(upper);
      if (norm && occupiedSet.has(norm)) return true;
      const live =
        (hotelId && norm ? liveTableStatusMap[`${hotelId}:${norm}`] : undefined) ||
        (norm ? liveTableStatusMap[norm] : undefined);
      return Boolean(live && live !== 'available');
    },
    [occupiedSet, hotelId, liveTableStatusMap]
  );

  const tableOptions = useMemo(
    () =>
      Array.from({ length: Math.max(0, totalTables) }, (_, i) => {
        const num = String(i + 1).padStart(2, '0');
        const id = `T-${num}`;
        return { id, label: `Table ${num}`, occupied: isTargetOccupied(id) };
      }),
    [totalTables, isTargetOccupied]
  );

  const roomOptions = useMemo(
    () =>
      Array.from({ length: Math.max(0, totalRooms) }, (_, i) => {
        const num = String(i + 1).padStart(2, '0');
        const id = `R-${num}`;
        return { id, label: `Room ${num}`, occupied: isTargetOccupied(id) };
      }),
    [totalRooms, isTargetOccupied]
  );

  const activeTargetStats = useMemo(() => {
    const list = source === 'table' ? tableOptions : source === 'room' ? roomOptions : [];
    const occupied = list.filter((i) => i.occupied).length;
    return { total: list.length, occupied, available: list.length - occupied };
  }, [source, tableOptions, roomOptions]);

  const filteredTargets = useMemo(() => {
    const list = source === 'table' ? tableOptions : source === 'room' ? roomOptions : [];
    // Hide already-occupied / ordered tables & rooms so custom bills can only pick free ones
    const availableOnly = list.filter((item) => !item.occupied);
    const q = targetSearch.trim().toLowerCase();
    if (!q) return availableOnly;
    return availableOnly.filter(
      (item) => item.id.toLowerCase().includes(q) || item.label.toLowerCase().includes(q)
    );
  }, [source, tableOptions, roomOptions, targetSearch]);

  const filteredMenu = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    if (!q) return menuItems;
    return menuItems.filter(
      (m) =>
        m.dishName.toLowerCase().includes(q) ||
        (m.categoryName || '').toLowerCase().includes(q)
    );
  }, [menuItems, menuSearch]);

  const changeQty = (itemId: string, delta: number) => {
    setQuantities((prev) => {
      const nextQty = Math.max(0, (prev[itemId] || 0) + delta);
      const next = { ...prev };
      if (nextQty === 0) delete next[itemId];
      else next[itemId] = nextQty;
      return next;
    });
  };

  const selectedItems = menuItems
    .filter((m) => (quantities[m.id] || 0) > 0)
    .map((m) => ({
      id: m.id,
      name: m.dishName,
      qty: quantities[m.id],
      price: m.price,
    }));

  const totalCount = selectedItems.reduce((sum, i) => sum + i.qty, 0);
  const subtotal = selectedItems.reduce((sum, i) => sum + i.qty * i.price, 0);

  const computedAdjustments = customAdjustments.map((adj) => {
    const computedAmount =
      adj.valueType === 'percentage'
        ? Math.round((subtotal * adj.value) / 100)
        : Math.round(adj.value);
    return { ...adj, computedAmount };
  });
  const customChargesTotal = computedAdjustments
    .filter((a) => a.kind === 'charge')
    .reduce((sum, a) => sum + a.computedAmount, 0);
  const discountTotal = Math.min(
    subtotal + customChargesTotal,
    computedAdjustments
      .filter((a) => a.kind === 'discount')
      .reduce((sum, a) => sum + a.computedAmount, 0)
  );
  const taxableAmount = Math.max(0, subtotal + customChargesTotal - discountTotal);
  const taxAmount = Math.round(taxableAmount * (taxPercent / 100));
  const grandTotal = taxableAmount + taxAmount;

  const handleAddCustomAdjustment = () => {
    const num = Number(adjValue);
    if (!adjLabel.trim() || !Number.isFinite(num) || num <= 0) {
      Alert.alert('Invalid adjustment', 'Enter a label and a value greater than 0.');
      return;
    }
    setCustomAdjustments((prev) => [
      ...prev,
      {
        adjustmentId: `adj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        kind: adjKind,
        label: adjLabel.trim(),
        valueType: adjValueType,
        value: num,
      },
    ]);
    setAdjLabel('');
    setAdjValue('');
  };

  const handleSave = async () => {
    if (selectedItems.length === 0) {
      Alert.alert('No items selected', 'Select at least one menu item and quantity.');
      return;
    }
    if (!hotelId) {
      Alert.alert('Missing hotel', 'Hotel context is not ready yet.');
      return;
    }

    setSubmitting(true);
    try {
      const targetCode =
        source === 'parcel'
          ? 'Parcel'
          : source === 'walk_in'
          ? 'Walk-in'
          : selectedLabel || 'Walk-in';

      // 1. Create guest session on backend
      const sessionRes = await apiRegistry.guestSessions.create(
        {
          hotelId,
          tableNo: targetCode,
        },
        { withAuth: true, withApiKey: true }
      );
      const createdSession = sessionRes.data.session;

      // 2. Place selected menu items as an order in that session
      const orderRes = await apiRegistry.guestSessions.placeOrder(
        createdSession.sessionId,
        {
          items: selectedItems.map((i) => ({
            menuItemId: i.id,
            quantity: i.qty,
          })),
        }
      );

      // 3. Apply custom charges/discounts if any were added
      if (customAdjustments.length > 0) {
        await apiRegistry.guestSessions.applyBillAdjustments({
          sessionIds: [createdSession.sessionId],
          adjustments: customAdjustments.map((a) => ({
            kind: a.kind,
            label: a.label,
            valueType: a.valueType,
            value: a.value,
          })),
          gstRatePercent: taxPercent,
        });
      }

      // 4. Update payment status if Paid or Partial was chosen
      if (status === 'Paid' || status === 'Partial') {
        await updateGuestPaymentStatus(createdSession.sessionId, {
          paymentStatus: status === 'Paid' ? 'paid' : 'partial',
          paymentNote: 'Custom bill',
        });
      }

      await refreshGuestSessions({ hotelId }).catch(() => {});

      const now = new Date();
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;

      onCreateBill({
        id: orderRes.data?.order?.orderNo
          ? `#${orderRes.data.order.orderNo}`
          : `#${createdSession.sessionId.slice(-6).toUpperCase()}`,
        sessionId: createdSession.sessionId,
        target: targetCode,
        targetType: source === 'room' ? 'Room' : source === 'parcel' ? 'Parcel' : 'Table',
        adjustments: computedAdjustments,
        customChargesTotal,
        discountTotal,
        gstAmount: taxAmount,
        items: selectedItems,
        subtotal,
        taxPercent,
        total: grandTotal,
        status,
        time: timeStr,
        isCustom: true,
      });
    } catch (err) {
      Alert.alert(
        'Bill creation failed',
        getApiErrorMessage(err, 'Could not create bill on the server.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const stepTranslate = stepAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [12, 0],
  });

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <Pressable
        onPress={step === 'items' ? () => animateStep('source') : onCancel}
        style={styles.backRow}
        hitSlop={8}
      >
        <MaterialIcons name="arrow-back" size={18} color={colors.primary} />
        <Text style={styles.backText}>
          {step === 'items' ? 'Change order type' : 'Back to bills'}
        </Text>
      </Pressable>

      {/* Progress Pills */}
      <View style={styles.stepsRow}>
        <View style={[styles.stepPill, step === 'source' && styles.stepPillActive]}>
          <Text style={[styles.stepText, step === 'source' && styles.stepTextActive]}>
            1. Order Type
          </Text>
        </View>
        <View style={[styles.stepPill, step === 'items' && styles.stepPillActive]}>
          <Text style={[styles.stepText, step === 'items' && styles.stepTextActive]}>
            2. Menu & Total
          </Text>
        </View>
      </View>

      <Animated.View style={{ opacity: stepAnim, transform: [{ translateY: stepTranslate }], gap: 14 }}>
        {step === 'source' ? (
          <>
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Select order type</Text>
              <View style={styles.sourceGrid}>
                {(
                  [
                    { key: 'walk_in', label: 'Walk-in', sub: 'Counter order', icon: 'directions-walk' as const },
                    { key: 'parcel', label: 'Parcel', sub: 'Takeaway', icon: 'takeout-dining' as const },
                    { key: 'table', label: 'Table', sub: `${totalTables} tables`, icon: 'table-restaurant' as const },
                    { key: 'room', label: 'Room', sub: `${totalRooms} rooms`, icon: 'hotel' as const },
                  ] as const
                ).map((opt) => {
                  const active = source === opt.key;
                  return (
                    <Pressable
                      key={opt.key}
                      onPress={() => {
                        setSource(opt.key);
                        setTargetSearch('');
                        if (opt.key === 'walk_in') {
                          setSelectedLabel('Walk-in');
                          animateStep('items');
                        } else if (opt.key === 'parcel') {
                          setSelectedLabel('Parcel');
                          animateStep('items');
                        }
                      }}
                      style={[styles.sourceCard, active && styles.sourceCardActive]}
                    >
                      <View
                        style={[
                          styles.sourceIcon,
                          active && { backgroundColor: 'rgba(255,255,255,0.2)' },
                        ]}
                      >
                        <MaterialIcons
                          name={opt.icon}
                          size={22}
                          color={active ? colors.onPrimary : colors.primary}
                        />
                      </View>
                      <Text style={[styles.sourceTitle, active && { color: colors.onPrimary }]}>
                        {opt.label}
                      </Text>
                      <Text
                        style={[
                          styles.sourceSub,
                          active && { color: colors.onPrimaryContainer },
                        ]}
                      >
                        {opt.sub}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {source === 'table' || source === 'room' ? (
              <View style={styles.card}>
                <View style={styles.targetHeaderRow}>
                  <Text style={styles.sectionTitle}>
                    Select {source === 'table' ? `table (${totalTables})` : `room (${totalRooms})`}
                  </Text>
                  <View style={styles.legendRow}>
                    <View style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: colors.success }]} />
                      <Text style={styles.legendText}>
                        Free ({activeTargetStats.available})
                      </Text>
                    </View>
                    <View style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: colors.warning }]} />
                      <Text style={styles.legendText}>
                        Occupied ({activeTargetStats.occupied})
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.searchBox}>
                  <MaterialIcons name="search" size={18} color={colors.onSurfaceVariant} />
                  <TextInput
                    style={styles.searchInput}
                    value={targetSearch}
                    onChangeText={setTargetSearch}
                    placeholder={`Search ${source} number...`}
                    placeholderTextColor="rgba(64, 73, 69, 0.6)"
                    keyboardType="default"
                  />
                </View>

                {filteredTargets.length === 0 ? (
                  <Text style={styles.emptyText}>
                    No {source}s found. Check hotel capacity settings.
                  </Text>
                ) : (
                  <ScrollView
                    style={styles.targetScroll}
                    contentContainerStyle={styles.targetGrid}
                    nestedScrollEnabled
                    showsVerticalScrollIndicator={false}
                  >
                    {filteredTargets.map((item) => {
                      const isSelected = selectedLabel === item.label;
                      return (
                        <Pressable
                          key={item.id}
                          onPress={() => {
                            setSelectedLabel(item.label);
                            animateStep('items');
                          }}
                          style={({ pressed }) => [
                            styles.targetTile,
                            item.occupied ? styles.targetTileOccupied : styles.targetTileAvailable,
                            isSelected && styles.targetTileActive,
                            pressed && styles.targetTilePressed,
                          ]}
                        >
                          <Text
                            style={[
                              styles.targetTileText,
                              item.occupied
                                ? { color: colors.onWarningContainer }
                                : { color: colors.onSuccessContainer },
                              isSelected && { color: colors.onPrimary },
                            ]}
                          >
                            {item.id}
                          </Text>
                          <Text
                            style={[
                              styles.targetStatusLabel,
                              item.occupied
                                ? { color: colors.warning }
                                : { color: colors.success },
                              isSelected && { color: colors.onPrimaryContainer },
                            ]}
                          >
                            {item.occupied ? 'Occupied' : 'Available'}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                )}
              </View>
            ) : null}
          </>
        ) : (
          <>
            <View style={styles.selectedBanner}>
              <MaterialIcons
                name={
                  source === 'walk_in'
                    ? 'directions-walk'
                    : source === 'parcel'
                    ? 'takeout-dining'
                    : source === 'room'
                    ? 'hotel'
                    : 'table-restaurant'
                }
                size={18}
                color={colors.primary}
              />
              <Text style={styles.selectedBannerText}>Order for: {selectedLabel}</Text>
              <Pressable onPress={() => animateStep('source')} hitSlop={8}>
                <Text style={styles.changeLink}>Change</Text>
              </Pressable>
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Select menu items</Text>
              <View style={styles.searchBox}>
                <MaterialIcons name="search" size={18} color={colors.onSurfaceVariant} />
                <TextInput
                  style={styles.searchInput}
                  value={menuSearch}
                  onChangeText={setMenuSearch}
                  placeholder="Search menu..."
                  placeholderTextColor="rgba(64, 73, 69, 0.6)"
                />
              </View>

              {menuLoading ? (
                <View style={{ gap: 10 }}>
                  {[1, 2, 3].map((k) => (
                    <SkeletonBox key={k} height={44} borderRadius={radii.default} />
                  ))}
                </View>
              ) : filteredMenu.length === 0 ? (
                <Text style={styles.emptyText}>No menu items found for this hotel.</Text>
              ) : (
                filteredMenu.map((item, idx) => {
                  const qty = quantities[item.id] || 0;
                  return (
                    <View key={item.id} style={[styles.menuRow, idx > 0 && styles.menuBorder]}>
                      <View style={styles.menuMeta}>
                        <Text style={styles.menuName}>{item.dishName}</Text>
                        <Text style={styles.menuSub}>
                          {item.categoryName || 'Menu'} · ₹{item.price}
                        </Text>
                      </View>
                      <View style={styles.stepper}>
                        <Pressable
                          onPress={() => changeQty(item.id, -1)}
                          style={[styles.stepBtn, qty === 0 && styles.stepBtnDisabled]}
                          disabled={qty === 0}
                        >
                          <MaterialIcons
                            name="remove"
                            size={16}
                            color={qty === 0 ? colors.outline : colors.primary}
                          />
                        </Pressable>
                        <Text style={styles.qtyText}>{qty}</Text>
                        <Pressable onPress={() => changeQty(item.id, 1)} style={styles.stepBtn}>
                          <MaterialIcons name="add" size={16} color={colors.primary} />
                        </Pressable>
                      </View>
                    </View>
                  );
                })
              )}
            </View>

            {/* Custom Charge / Discount Adjustments */}
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Charge / Discount</Text>
              <View style={styles.rowWrap}>
                {(['discount', 'charge'] as const).map((k) => (
                  <Pressable
                    key={k}
                    onPress={() => setAdjKind(k)}
                    style={[styles.chip, adjKind === k && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, adjKind === k && styles.chipTextActive]}>
                      {k === 'discount' ? '− Discount' : '+ Charge'}
                    </Text>
                  </Pressable>
                ))}
                {(['fixed', 'percentage'] as const).map((t) => (
                  <Pressable
                    key={t}
                    onPress={() => setAdjValueType(t)}
                    style={[styles.chip, adjValueType === t && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, adjValueType === t && styles.chipTextActive]}>
                      {t === 'fixed' ? '₹ Fixed' : '% Percent'}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <View style={styles.adjRow}>
                <TextInput
                  style={[styles.searchInput, styles.adjInput, { flex: 1.5 }]}
                  value={adjLabel}
                  onChangeText={setAdjLabel}
                  placeholder="Label (e.g. Festive Offer)"
                  placeholderTextColor="rgba(64, 73, 69, 0.6)"
                />
                <TextInput
                  style={[styles.searchInput, styles.adjInput, { flex: 0.7 }]}
                  value={adjValue}
                  onChangeText={setAdjValue}
                  placeholder={adjValueType === 'fixed' ? '₹' : '%'}
                  keyboardType="numeric"
                  placeholderTextColor="rgba(64, 73, 69, 0.6)"
                />
                <Pressable onPress={handleAddCustomAdjustment} style={styles.adjAddBtn}>
                  <Text style={styles.adjAddText}>Add</Text>
                </Pressable>
              </View>

              {computedAdjustments.map((adj) => (
                <View key={adj.adjustmentId} style={styles.adjItemRow}>
                  <Text style={styles.adjItemLabel}>
                    {adj.kind === 'discount' ? '−' : '+'} {adj.label} (
                    {adj.valueType === 'percentage' ? `${adj.value}%` : `₹${adj.value}`})
                  </Text>
                  <Text
                    style={[
                      styles.adjItemVal,
                      adj.kind === 'discount' && { color: colors.success },
                    ]}
                  >
                    {adj.kind === 'discount' ? '−' : '+'}₹{adj.computedAmount}
                  </Text>
                  <Pressable
                    onPress={() =>
                      setCustomAdjustments((prev) =>
                        prev.filter((a) => a.adjustmentId !== adj.adjustmentId)
                      )
                    }
                    hitSlop={8}
                  >
                    <MaterialIcons name="delete-outline" size={18} color={colors.error} />
                  </Pressable>
                </View>
              ))}
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>GST & payment status</Text>
              <View style={styles.rowWrap}>
                {TAX_OPTIONS.map((t) => (
                  <Pressable
                    key={t}
                    onPress={() => setTaxPercent(t)}
                    style={[styles.chip, taxPercent === t && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, taxPercent === t && styles.chipTextActive]}>
                      {t}% GST
                    </Text>
                  </Pressable>
                ))}
              </View>

              <View style={styles.rowWrap}>
                {(['Pending', 'Partial', 'Paid'] as const).map((s) => (
                  <Pressable
                    key={s}
                    onPress={() => setStatus(s)}
                    style={[styles.chip, status === s && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, status === s && styles.chipTextActive]}>
                      {s}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.summaryCard}>
              <View style={styles.sumRow}>
                <Text style={styles.sumLabel}>Selected ({totalCount} items)</Text>
                <Text style={styles.sumMono}>₹{subtotal.toLocaleString()}</Text>
              </View>
              <View style={styles.sumRow}>
                <Text style={styles.sumLabel}>GST ({taxPercent}%)</Text>
                <Text style={styles.sumMono}>₹{taxAmount.toLocaleString()}</Text>
              </View>
              <View style={[styles.sumRow, styles.totalRow]}>
                <Text style={styles.totalLabel}>Grand Total</Text>
                <Text style={styles.totalValue}>₹{grandTotal.toLocaleString()}</Text>
              </View>
            </View>

            <Pressable
              disabled={submitting}
              onPress={() => void handleSave()}
              style={({ pressed }) => [
                styles.submitBtn,
                (pressed || submitting) && styles.submitBtnPressed,
              ]}
            >
              {submitting ? (
                <ActivityIndicator size="small" color={colors.onPrimary} />
              ) : (
                <Text style={styles.submitBtnText}>
                  Create bill · ₹{grandTotal.toLocaleString()}
                </Text>
              )}
            </Pressable>
          </>
        )}
      </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.surface },
  container: { padding: 16, gap: 14, paddingBottom: 112 },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
  backText: { ...typography.labelMd, color: colors.primary },
  stepsRow: { flexDirection: 'row', gap: 8 },
  stepPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceContainerHigh,
    alignItems: 'center',
  },
  stepPillActive: { backgroundColor: colors.primary },
  stepText: { ...typography.labelSm, color: colors.onSurfaceVariant },
  stepTextActive: { color: colors.onPrimary },
  card: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 14,
    gap: 12,
    ...shadows.card,
  },
  sectionTitle: { ...typography.titleSm, color: colors.onSurface },
  sourceGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  sourceCard: {
    flexBasis: '47%',
    flexGrow: 1,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLow,
    padding: 14,
    gap: 6,
  },
  sourceCardActive: { borderColor: colors.primary, backgroundColor: colors.primary },
  sourceIcon: {
    width: 38,
    height: 38,
    borderRadius: radii.default,
    backgroundColor: colors.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sourceTitle: { ...typography.titleSm, color: colors.onSurface },
  sourceSub: { ...typography.labelSm, color: colors.onSurfaceVariant },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 42,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    paddingHorizontal: 12,
  },
  searchInput: { flex: 1, ...typography.bodySm, color: colors.onSurface },
  targetHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { ...typography.labelSm, fontSize: 11, color: colors.onSurfaceVariant },
  targetScroll: { maxHeight: 280 },
  targetGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  targetTile: {
    width: '31%',
    minWidth: 84,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    alignItems: 'center',
    gap: 2,
  },
  targetTileAvailable: {
    backgroundColor: '#E8F7EC',
    borderColor: '#72C98A',
  },
  targetTileOccupied: {
    backgroundColor: colors.warningContainer,
    borderColor: '#E59B69',
  },
  targetTileActive: { borderColor: colors.primary, backgroundColor: colors.primary },
  targetTilePressed: { opacity: 0.85 },
  targetTileText: { ...typography.monoSm, color: colors.onSurface },
  targetStatusLabel: { ...typography.labelSm, fontSize: 10 },
  emptyText: { ...typography.bodySm, color: colors.onSurfaceVariant, textAlign: 'center', paddingVertical: 10 },
  selectedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: radii.default,
    backgroundColor: colors.surfaceVariant,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  selectedBannerText: { ...typography.labelLg, color: colors.primary, flex: 1 },
  changeLink: { ...typography.labelSm, color: colors.primary, textDecorationLine: 'underline' },
  menuRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8, gap: 10 },
  menuBorder: { borderTopWidth: 1, borderTopColor: colors.surfaceContainer },
  menuMeta: { flex: 1, gap: 2 },
  menuName: { ...typography.bodyMd, color: colors.onSurface },
  menuSub: { ...typography.monoSm, color: colors.onSurfaceVariant },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surfaceContainerLow,
    borderRadius: radii.full,
    padding: 3,
  },
  stepBtn: {
    width: 28,
    height: 28,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceContainerLowest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnDisabled: { opacity: 0.45 },
  qtyText: { ...typography.monoMd, color: colors.onSurface, minWidth: 18, textAlign: 'center' },
  rowWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flex: 1,
    minWidth: 72,
    paddingVertical: 8,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    alignItems: 'center',
  },
  chipActive: { borderColor: colors.primary, backgroundColor: colors.primary },
  chipText: { ...typography.labelSm, color: colors.onSurfaceVariant },
  chipTextActive: { color: colors.onPrimary },
  summaryCard: {
    borderRadius: radii.md,
    backgroundColor: colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 14,
    gap: 6,
  },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between' },
  sumLabel: { ...typography.bodySm, color: colors.onSurfaceVariant },
  sumMono: { ...typography.monoSm, color: colors.onSurface },
  totalRow: { borderTopWidth: 1, borderTopColor: colors.outlineVariant, paddingTop: 8, marginTop: 2 },
  totalLabel: { ...typography.titleSm, color: colors.onSurface },
  totalValue: { ...typography.titleLg, color: colors.primary, fontVariant: ['tabular-nums'] },
  submitBtn: {
    minHeight: 48,
    borderRadius: radii.default,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.card,
  },
  submitBtnPressed: { backgroundColor: colors.primaryContainer },
  submitBtnText: { ...typography.labelLg, color: colors.onPrimary },
  adjRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  adjInput: {
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radii.default,
    paddingHorizontal: 10,
    minHeight: 40,
    backgroundColor: colors.surfaceContainerLowest,
  },
  adjAddBtn: {
    backgroundColor: colors.secondary,
    borderRadius: radii.default,
    paddingHorizontal: 14,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  adjAddText: { ...typography.labelMd, color: colors.onSecondary },
  adjItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceContainer,
  },
  adjItemLabel: { ...typography.bodySm, color: colors.onSurface, flex: 1 },
  adjItemVal: { ...typography.monoSm, color: colors.onSurface },
});
