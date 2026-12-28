import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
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
  type HotelDiscountMode,
} from '../api';
import { SkeletonBox } from './SkeletonLoader';
import { colors, fonts, radii, shadows } from '../theme/tokens';

interface HotelSettingsCardProps {
  hotelId?: string;
  role?: string;
}

const DISCOUNT_MODES: Array<{ key: HotelDiscountMode; label: string }> = [
  { key: 'none', label: 'None' },
  { key: 'menu', label: 'Menu' },
  { key: 'all_bills', label: 'All Bills' },
  { key: 'both', label: 'Both' },
];

export function HotelSettingsCard({ hotelId, role }: HotelSettingsCardProps) {
  const canEdit = role === 'owner' || role === 'manager' || role === 'billing';

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [gstNo, setGstNo] = useState('');
  const [defaultGstRate, setDefaultGstRate] = useState('5');
  const [discountMode, setDiscountMode] = useState<HotelDiscountMode>('none');

  const [discEnabled, setDiscEnabled] = useState(false);
  const [discLabel, setDiscLabel] = useState('');
  const [discType, setDiscType] = useState<'fixed' | 'percentage'>('percentage');
  const [discValue, setDiscValue] = useState('0');

  const [chgEnabled, setChgEnabled] = useState(false);
  const [chgLabel, setChgLabel] = useState('');
  const [chgType, setChgType] = useState<'fixed' | 'percentage'>('fixed');
  const [chgValue, setChgValue] = useState('0');

  const loadSettings = useCallback(async () => {
    if (!hotelId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await apiRegistry.hotels.getSettings(hotelId);
      const d = res.data;
      setGstNo(d.gstNo || '');
      setDefaultGstRate(String(d.settings.defaultGstRatePercent ?? 0));
      setDiscountMode(d.settings.discountMode || 'none');
      setDiscEnabled(Boolean(d.settings.globalDiscountEnabled));
      setDiscLabel(d.settings.globalDiscountLabel || '');
      setDiscType(d.settings.globalDiscountType || 'percentage');
      setDiscValue(String(d.settings.globalDiscountValue ?? 0));
      setChgEnabled(Boolean(d.settings.globalChargeEnabled));
      setChgLabel(d.settings.globalChargeLabel || '');
      setChgType(d.settings.globalChargeType || 'fixed');
      setChgValue(String(d.settings.globalChargeValue ?? 0));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load hotel billing settings.'));
    } finally {
      setLoading(false);
    }
  }, [hotelId]);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const handleSave = async () => {
    if (!hotelId || !canEdit) return;
    setSaving(true);
    try {
      await apiRegistry.hotels.updateSettings(hotelId, {
        gstNo: gstNo.trim() || null,
        discountMode,
        defaultGstRatePercent: Number(defaultGstRate) || 0,
        globalDiscountEnabled: discEnabled,
        globalDiscountLabel: discLabel.trim() || 'Discount',
        globalDiscountType: discType,
        globalDiscountValue: Number(discValue) || 0,
        globalChargeEnabled: chgEnabled,
        globalChargeLabel: chgLabel.trim() || 'Service Charge',
        globalChargeType: chgType,
        globalChargeValue: Number(chgValue) || 0,
      });
      Alert.alert('Saved', 'Hotel billing & GST settings updated.');
    } catch (err) {
      Alert.alert('Save failed', getApiErrorMessage(err, 'Could not update settings.'));
    } finally {
      setSaving(false);
    }
  };

  if (!hotelId) return null;

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Hotel Billing &amp; GST Settings</Text>
          <Text style={styles.sub}>
            {canEdit
              ? 'Configure global discounts, charges, and default GST.'
              : 'View-only mode. Only Owner, Manager, or Billing can edit.'}
          </Text>
        </View>
        <View style={[styles.roleBadge, !canEdit && styles.roleBadgeReadOnly]}>
          <MaterialIcons
            name={canEdit ? 'edit' : 'lock-outline'}
            size={13}
            color={canEdit ? colors.primary : colors.onSurfaceVariant}
          />
          <Text style={[styles.roleBadgeText, !canEdit && { color: colors.onSurfaceVariant }]}>
            {canEdit ? 'Editable' : 'Read-only'}
          </Text>
        </View>
      </View>

      {loading ? (
        <View style={{ gap: 10, marginTop: 6 }}>
          <SkeletonBox height={40} borderRadius={radii.default} />
          <SkeletonBox height={40} borderRadius={radii.default} />
        </View>
      ) : error ? (
        <Pressable onPress={() => void loadSettings()} style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
      ) : (
        <View style={styles.body}>
          {/* GST Number & Rate */}
          <View style={styles.row2}>
            <View style={{ flex: 1.5, gap: 4 }}>
              <Text style={styles.label}>GST Number</Text>
              <TextInput
                value={gstNo}
                onChangeText={setGstNo}
                editable={canEdit}
                placeholder="No GSTIN set"
                placeholderTextColor={colors.outline}
                style={[styles.input, !canEdit && styles.inputDisabled]}
              />
            </View>
            <View style={{ flex: 0.8, gap: 4 }}>
              <Text style={styles.label}>GST %</Text>
              <TextInput
                value={defaultGstRate}
                onChangeText={setDefaultGstRate}
                editable={canEdit}
                keyboardType="numeric"
                style={[styles.input, !canEdit && styles.inputDisabled]}
              />
            </View>
          </View>

          {/* Discount Mode */}
          <View style={{ gap: 6 }}>
            <Text style={styles.label}>Discount Mode</Text>
            <View style={styles.pillRow}>
              {DISCOUNT_MODES.map((m) => {
                const active = discountMode === m.key;
                return (
                  <Pressable
                    key={m.key}
                    disabled={!canEdit}
                    onPress={() => setDiscountMode(m.key)}
                    style={[styles.pill, active && styles.pillActive]}
                  >
                    <Text style={[styles.pillText, active && styles.pillTextActive]}>
                      {m.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Global Discount */}
          <View style={styles.subBox}>
            <View style={styles.switchRow}>
              <Text style={styles.subTitle}>Global Bill Discount</Text>
              <Switch
                value={discEnabled}
                onValueChange={setDiscEnabled}
                disabled={!canEdit}
                trackColor={{ false: colors.outlineVariant, true: colors.primary }}
              />
            </View>
            {discEnabled && (
              <View style={styles.row2}>
                <TextInput
                  value={discLabel}
                  onChangeText={setDiscLabel}
                  editable={canEdit}
                  placeholder="Label"
                  style={[styles.input, { flex: 1.3 }, !canEdit && styles.inputDisabled]}
                />
                <TextInput
                  value={discValue}
                  onChangeText={setDiscValue}
                  editable={canEdit}
                  keyboardType="numeric"
                  placeholder="Value"
                  style={[styles.input, { flex: 0.7 }, !canEdit && styles.inputDisabled]}
                />
                <Pressable
                  disabled={!canEdit}
                  onPress={() =>
                    setDiscType((t) => (t === 'fixed' ? 'percentage' : 'fixed'))
                  }
                  style={styles.typeBtn}
                >
                  <Text style={styles.typeBtnText}>
                    {discType === 'fixed' ? '₹' : '%'}
                  </Text>
                </Pressable>
              </View>
            )}
          </View>

          {/* Global Charge */}
          <View style={styles.subBox}>
            <View style={styles.switchRow}>
              <Text style={styles.subTitle}>Global Bill Charge</Text>
              <Switch
                value={chgEnabled}
                onValueChange={setChgEnabled}
                disabled={!canEdit}
                trackColor={{ false: colors.outlineVariant, true: colors.primary }}
              />
            </View>
            {chgEnabled && (
              <View style={styles.row2}>
                <TextInput
                  value={chgLabel}
                  onChangeText={setChgLabel}
                  editable={canEdit}
                  placeholder="Label"
                  style={[styles.input, { flex: 1.3 }, !canEdit && styles.inputDisabled]}
                />
                <TextInput
                  value={chgValue}
                  onChangeText={setChgValue}
                  editable={canEdit}
                  keyboardType="numeric"
                  placeholder="Value"
                  style={[styles.input, { flex: 0.7 }, !canEdit && styles.inputDisabled]}
                />
                <Pressable
                  disabled={!canEdit}
                  onPress={() =>
                    setChgType((t) => (t === 'fixed' ? 'percentage' : 'fixed'))
                  }
                  style={styles.typeBtn}
                >
                  <Text style={styles.typeBtnText}>
                    {chgType === 'fixed' ? '₹' : '%'}
                  </Text>
                </Pressable>
              </View>
            )}
          </View>

          {canEdit && (
            <Pressable
              disabled={saving}
              onPress={() => void handleSave()}
              style={({ pressed }) => [styles.saveBtn, (pressed || saving) && styles.pressed]}
            >
              {saving ? (
                <ActivityIndicator size="small" color={colors.onPrimary} />
              ) : (
                <Text style={styles.saveBtnText}>Save Hotel Settings</Text>
              )}
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 16,
    gap: 12,
    ...shadows.card,
  },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  title: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.onSurface },
  sub: { fontFamily: fonts.body, fontSize: 12, color: colors.onSurfaceVariant, marginTop: 2 },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surfaceVariant,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radii.full,
  },
  roleBadgeReadOnly: { backgroundColor: colors.surfaceContainerHigh },
  roleBadgeText: { fontFamily: fonts.bodySemiBold, fontSize: 11, color: colors.primary },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.errorContainer,
    borderRadius: radii.default,
    padding: 10,
  },
  errorText: { fontFamily: fonts.body, fontSize: 12, color: colors.onErrorContainer, flex: 1 },
  retryText: { fontFamily: fonts.bodySemiBold, fontSize: 12, color: colors.primary },
  body: { gap: 12 },
  row2: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  label: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.onSurfaceVariant },
  input: {
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: radii.default,
    backgroundColor: colors.surfaceContainerLow,
    paddingHorizontal: 10,
    height: 40,
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.onSurface,
  },
  inputDisabled: { opacity: 0.7, backgroundColor: colors.surfaceContainer },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLow,
  },
  pillActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  pillText: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.onSurface },
  pillTextActive: { color: colors.onPrimary },
  subBox: {
    backgroundColor: colors.surfaceContainerLow,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    padding: 10,
    gap: 8,
  },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  subTitle: { fontFamily: fonts.bodySemiBold, fontSize: 13, color: colors.onSurface },
  typeBtn: {
    width: 40,
    height: 40,
    borderRadius: radii.default,
    backgroundColor: colors.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeBtnText: { fontFamily: fonts.monoMedium, fontSize: 15, color: colors.primary },
  saveBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.default,
    paddingVertical: 12,
    alignItems: 'center',
  },
  saveBtnText: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.onPrimary },
  pressed: { opacity: 0.85 },
});
