import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { apiRegistry, getApiErrorMessage } from '../../api';
import {
  HotelServiceType,
  mapApiHotelToOwnerHotel,
  OwnerHotel,
  saveHotelGst,
} from '../../types/owner';
import { colors, radii, shadows, typography } from '../../theme/tokens';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface OwnerCreateHotelScreenProps {
  editingHotel?: OwnerHotel | null;
  onCreateHotel: (hotel: OwnerHotel) => void;
  onUpdateHotel?: (hotel: OwnerHotel) => void;
  onCancel: () => void;
}

const SERVICE_OPTIONS: Array<{
  value: HotelServiceType;
  label: string;
  icon: 'table-restaurant' | 'hotel' | 'apartment';
}> = [
  { value: 'tables', label: 'Table only', icon: 'table-restaurant' },
  { value: 'rooms', label: 'Room only', icon: 'hotel' },
  { value: 'both', label: 'Both', icon: 'apartment' },
];

export function OwnerCreateHotelScreen({
  editingHotel = null,
  onCreateHotel,
  onUpdateHotel,
  onCancel,
}: OwnerCreateHotelScreenProps) {
  const isEditing = Boolean(editingHotel);

  const [hotelName, setHotelName] = useState(editingHotel?.name || '');
  const [city, setCity] = useState(editingHotel?.city || '');
  const [pinCode, setPinCode] = useState(editingHotel?.pinCode || '');
  const [fullAddress, setFullAddress] = useState(editingHotel?.fullAddress || '');
  const [gstNo, setGstNo] = useState(editingHotel?.gstNo || '');
  const [serviceType, setServiceType] = useState<HotelServiceType>(
    editingHotel?.serviceType || 'both'
  );
  const [tableCount, setTableCount] = useState(
    editingHotel && editingHotel.totalTables > 0 ? String(editingHotel.totalTables) : ''
  );
  const [roomCount, setRoomCount] = useState(
    editingHotel && editingHotel.totalRooms > 0 ? String(editingHotel.totalRooms) : ''
  );

  const [managerName, setManagerName] = useState('');
  const [managerEmail, setManagerEmail] = useState('');
  const [managerPassword, setManagerPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const showTables = serviceType === 'tables' || serviceType === 'both';
  const showRooms = serviceType === 'rooms' || serviceType === 'both';

  const clearError = (key: string) => {
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleSubmit = async () => {
    const nextErrors: Record<string, string> = {};

    if (hotelName.trim().length < 2) nextErrors.hotelName = 'Enter hotel name.';
    if (city.trim().length < 2) nextErrors.city = 'Enter city.';
    if (!/^[A-Za-z0-9 -]{4,16}$/.test(pinCode.trim())) {
      nextErrors.pinCode = 'Enter valid pin code.';
    }
    if (fullAddress.trim().length < 5) nextErrors.fullAddress = 'Enter full address.';

    if (showTables && (!tableCount.trim() || Number(tableCount) <= 0)) {
      nextErrors.tableCount = 'Enter table count (> 0).';
    }
    if (showRooms && (!roomCount.trim() || Number(roomCount) <= 0)) {
      nextErrors.roomCount = 'Enter room count (> 0).';
    }

    if (!isEditing) {
      if (managerName.trim().length < 1) nextErrors.managerName = 'Enter manager name.';
      if (!EMAIL_REGEX.test(managerEmail.trim())) {
        nextErrors.managerEmail = 'Enter valid email.';
      }
      if (managerPassword.length < 8) {
        nextErrors.managerPassword = 'Minimum 8 characters.';
      }
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      const cleanGst = gstNo.trim().toUpperCase();

      if (isEditing && editingHotel) {
        const res = await apiRegistry.hotels.update(editingHotel.id, {
          name: hotelName.trim(),
          city: city.trim(),
          pinCode: pinCode.trim(),
          fullAddress: fullAddress.trim(),
          serviceType,
          totalTables: showTables ? Number(tableCount) : 0,
          totalRooms: showRooms ? Number(roomCount) : 0,
        });
        saveHotelGst(editingHotel.id, cleanGst);
        const updated = mapApiHotelToOwnerHotel(res.data);
        onUpdateHotel?.({
          ...updated,
          gstNo: cleanGst || undefined,
          managerEmail: editingHotel.managerEmail,
        });
      } else {
        const res = await apiRegistry.hotels.create({
          name: hotelName.trim(),
          city: city.trim(),
          pinCode: pinCode.trim(),
          fullAddress: fullAddress.trim(),
          serviceType,
          totalTables: showTables ? Number(tableCount) : 0,
          totalRooms: showRooms ? Number(roomCount) : 0,
          manager: {
            name: managerName.trim(),
            email: managerEmail.trim(),
            password: managerPassword,
          },
        });
        saveHotelGst(res.data.hotel.id, cleanGst);
        const createdHotel = mapApiHotelToOwnerHotel(res.data.hotel);
        onCreateHotel({
          ...createdHotel,
          gstNo: cleanGst || undefined,
          managerName: createdHotel.managerName || managerName.trim(),
          managerEmail: managerEmail.trim(),
        });
      }
    } catch (err) {
      Alert.alert(
        isEditing ? 'Update hotel failed' : 'Create hotel failed',
        getApiErrorMessage(err, 'Unable to save hotel. Please try again.')
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <Pressable onPress={onCancel} style={styles.backRow} hitSlop={8}>
        <MaterialIcons name="arrow-back" size={18} color={colors.primary} />
        <Text style={styles.backText}>Back</Text>
      </Pressable>

      <View style={styles.pageHeader}>
        <Text style={styles.headline}>{isEditing ? 'Edit hotel' : 'Create hotel'}</Text>
        <Text style={styles.subtitle}>
          {isEditing
            ? 'Update property details, GST number, and capacity.'
            : 'Add property details, GST number, service capacity, and assign a manager account.'}
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Property details</Text>

        <View style={styles.field}>
          <Text style={styles.label}>Hotel name</Text>
          <TextInput
            style={[styles.input, errors.hotelName && styles.inputError]}
            value={hotelName}
            onChangeText={(t) => {
              setHotelName(t);
              clearError('hotelName');
            }}
            placeholder="e.g. Sapphire Bay Resort"
            placeholderTextColor="rgba(64, 73, 69, 0.6)"
          />
          {errors.hotelName ? <Text style={styles.errorText}>{errors.hotelName}</Text> : null}
        </View>

        <View style={styles.row2}>
          <View style={[styles.field, styles.flex1]}>
            <Text style={styles.label}>City</Text>
            <TextInput
              style={[styles.input, errors.city && styles.inputError]}
              value={city}
              onChangeText={(t) => {
                setCity(t);
                clearError('city');
              }}
              placeholder="e.g. Mumbai"
              placeholderTextColor="rgba(64, 73, 69, 0.6)"
            />
            {errors.city ? <Text style={styles.errorText}>{errors.city}</Text> : null}
          </View>

          <View style={[styles.field, styles.pinCol]}>
            <Text style={styles.label}>Pin code</Text>
            <TextInput
              style={[styles.input, styles.monoInput, errors.pinCode && styles.inputError]}
              value={pinCode}
              onChangeText={(t) => {
                setPinCode(t.replace(/\D/g, '').slice(0, 6));
                clearError('pinCode');
              }}
              placeholder="400001"
              placeholderTextColor="rgba(64, 73, 69, 0.6)"
              keyboardType="number-pad"
              maxLength={6}
            />
            {errors.pinCode ? <Text style={styles.errorText}>{errors.pinCode}</Text> : null}
          </View>
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Full address</Text>
          <TextInput
            style={[styles.input, styles.multiline, errors.fullAddress && styles.inputError]}
            value={fullAddress}
            onChangeText={(t) => {
              setFullAddress(t);
              clearError('fullAddress');
            }}
            placeholder="Building, street, landmark, state"
            placeholderTextColor="rgba(64, 73, 69, 0.6)"
            multiline
          />
          {errors.fullAddress ? <Text style={styles.errorText}>{errors.fullAddress}</Text> : null}
        </View>

        <View style={styles.field}>
          <View style={styles.labelRow}>
            <Text style={styles.label}>GST no</Text>
            <Text style={styles.optionalTag}>Optional</Text>
          </View>
          <TextInput
            style={[styles.input, styles.monoInput]}
            value={gstNo}
            onChangeText={(t) => setGstNo(t.toUpperCase())}
            placeholder="e.g. 22AAAAA0000A1Z5"
            placeholderTextColor="rgba(64, 73, 69, 0.6)"
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={15}
          />
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Service type & capacity</Text>

        <View style={styles.serviceRow}>
          {SERVICE_OPTIONS.map((opt) => {
            const active = serviceType === opt.value;
            return (
              <Pressable
                key={opt.value}
                onPress={() => {
                  setServiceType(opt.value);
                  clearError('tableCount');
                  clearError('roomCount');
                }}
                style={[styles.serviceOption, active && styles.serviceOptionActive]}
              >
                <MaterialIcons
                  name={opt.icon}
                  size={18}
                  color={active ? colors.onPrimary : colors.onSurfaceVariant}
                />
                <Text
                  style={[
                    styles.serviceOptionText,
                    active && styles.serviceOptionTextActive,
                  ]}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.row2}>
          {showTables ? (
            <View style={[styles.field, styles.flex1]}>
              <Text style={styles.label}>Table count</Text>
              <TextInput
                style={[styles.input, styles.monoInput, errors.tableCount && styles.inputError]}
                value={tableCount}
                onChangeText={(t) => {
                  setTableCount(t.replace(/\D/g, ''));
                  clearError('tableCount');
                }}
                placeholder="e.g. 20"
                placeholderTextColor="rgba(64, 73, 69, 0.6)"
                keyboardType="number-pad"
              />
              {errors.tableCount ? <Text style={styles.errorText}>{errors.tableCount}</Text> : null}
            </View>
          ) : null}

          {showRooms ? (
            <View style={[styles.field, styles.flex1]}>
              <Text style={styles.label}>Room count</Text>
              <TextInput
                style={[styles.input, styles.monoInput, errors.roomCount && styles.inputError]}
                value={roomCount}
                onChangeText={(t) => {
                  setRoomCount(t.replace(/\D/g, ''));
                  clearError('roomCount');
                }}
                placeholder="e.g. 30"
                placeholderTextColor="rgba(64, 73, 69, 0.6)"
                keyboardType="number-pad"
              />
              {errors.roomCount ? <Text style={styles.errorText}>{errors.roomCount}</Text> : null}
            </View>
          ) : null}
        </View>
      </View>

      {!isEditing ? (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Manager account</Text>

          <View style={styles.field}>
            <Text style={styles.label}>Manager name</Text>
            <TextInput
              style={[styles.input, errors.managerName && styles.inputError]}
              value={managerName}
              onChangeText={(t) => {
                setManagerName(t);
                clearError('managerName');
              }}
              placeholder="e.g. Vikram Rao"
              placeholderTextColor="rgba(64, 73, 69, 0.6)"
              autoCapitalize="words"
            />
            {errors.managerName ? <Text style={styles.errorText}>{errors.managerName}</Text> : null}
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={[styles.input, errors.managerEmail && styles.inputError]}
              value={managerEmail}
              onChangeText={(t) => {
                setManagerEmail(t);
                clearError('managerEmail');
              }}
              placeholder="manager@hotel.com"
              placeholderTextColor="rgba(64, 73, 69, 0.6)"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
            {errors.managerEmail ? <Text style={styles.errorText}>{errors.managerEmail}</Text> : null}
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Password</Text>
            <View style={[styles.passwordWrap, errors.managerPassword && styles.inputError]}>
              <TextInput
                style={styles.passwordInput}
                value={managerPassword}
                onChangeText={(t) => {
                  setManagerPassword(t);
                  clearError('managerPassword');
                }}
                placeholder="Minimum 8 characters"
                placeholderTextColor="rgba(64, 73, 69, 0.6)"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Pressable
                onPress={() => setShowPassword((prev) => !prev)}
                style={styles.eyeBtn}
                hitSlop={6}
              >
                <MaterialIcons
                  name={showPassword ? 'visibility-off' : 'visibility'}
                  size={18}
                  color={colors.onSurfaceVariant}
                />
              </Pressable>
            </View>
            {errors.managerPassword ? (
              <Text style={styles.errorText}>{errors.managerPassword}</Text>
            ) : null}
          </View>
        </View>
      ) : null}

      <View style={styles.footerActions}>
        <Pressable onPress={onCancel} style={styles.cancelBtn}>
          <Text style={styles.cancelBtnText}>Cancel</Text>
        </Pressable>
        <Pressable
          onPress={handleSubmit}
          disabled={isSubmitting}
          style={({ pressed }) => [
            styles.submitBtn,
            pressed && !isSubmitting && styles.submitBtnPressed,
            isSubmitting && { opacity: 0.7 },
          ]}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color={colors.onPrimary} />
          ) : (
            <Text style={styles.submitBtnText}>
              {isEditing ? 'Save changes' : 'Create hotel'}
            </Text>
          )}
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.surface },
  container: { padding: 16, gap: 16, paddingBottom: 112 },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
  backText: { ...typography.labelMd, color: colors.primary },
  pageHeader: { gap: 4 },
  headline: { ...typography.headlineSm, color: colors.onSurface },
  subtitle: { ...typography.bodySm, color: colors.onSurfaceVariant },
  card: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    padding: 16,
    gap: 14,
    ...shadows.card,
  },
  sectionTitle: { ...typography.titleSm, color: colors.onSurface },
  field: { gap: 6 },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { ...typography.labelMd, color: colors.onSurface },
  optionalTag: { ...typography.labelSm, color: colors.onSurfaceVariant },
  input: {
    minHeight: 44,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    paddingHorizontal: 12,
    paddingVertical: 10,
    ...typography.bodyMd,
    color: colors.onSurface,
  },
  monoInput: { ...typography.monoMd, color: colors.onSurface },
  multiline: { minHeight: 74, textAlignVertical: 'top' },
  inputError: { borderColor: colors.error },
  errorText: { ...typography.labelSm, color: colors.error },
  row2: { flexDirection: 'row', gap: 10 },
  flex1: { flex: 1 },
  pinCol: { width: 126 },
  serviceRow: { flexDirection: 'row', gap: 8 },
  serviceOption: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
  },
  serviceOptionActive: { borderColor: colors.primary, backgroundColor: colors.primary },
  serviceOptionText: { ...typography.labelSm, color: colors.onSurface, textAlign: 'center' },
  serviceOptionTextActive: { color: colors.onPrimary },
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
  },
  passwordInput: {
    flex: 1,
    ...typography.bodyMd,
    color: colors.onSurface,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  eyeBtn: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', marginRight: 2 },
  footerActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  cancelBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: radii.default,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: { ...typography.labelLg, color: colors.onSurface },
  submitBtn: {
    flex: 1.6,
    minHeight: 48,
    borderRadius: radii.default,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.card,
  },
  submitBtnPressed: { backgroundColor: colors.primaryContainer },
  submitBtnText: { ...typography.labelLg, color: colors.onPrimary },
});
