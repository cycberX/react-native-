import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

import { UserRole } from '../config/roleNavigation';

const SESSION_KEY = 'socialdine_auth_session_v1';

/** 20 hours in milliseconds (matches backend 20h JWT expiry) */
export const SESSION_TTL_MS = 20 * 60 * 60 * 1000;

export interface StoredAuthSession {
  email: string;
  role: UserRole;
  loginAt: number;
  expiresAt: number;
}

async function setRawItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function getRawItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    return AsyncStorage.getItem(key);
  }
  return SecureStore.getItemAsync(key);
}

async function deleteRawItem(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export async function saveAuthSession(
  email: string,
  role: UserRole = 'owner'
): Promise<StoredAuthSession> {
  const now = Date.now();
  const session: StoredAuthSession = {
    email,
    role,
    loginAt: now,
    expiresAt: now + SESSION_TTL_MS,
  };
  await setRawItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

export async function loadValidAuthSession(): Promise<StoredAuthSession | null> {
  try {
    const raw = await getRawItem(SESSION_KEY);
    if (!raw) return null;

    const session = JSON.parse(raw) as StoredAuthSession;
    if (!session?.email || !session?.expiresAt) {
      await clearAuthSession();
      return null;
    }

    if (Date.now() >= session.expiresAt) {
      await clearAuthSession();
      return null;
    }

    return session;
  } catch {
    await clearAuthSession();
    return null;
  }
}

export async function clearAuthSession(): Promise<void> {
  try {
    await deleteRawItem(SESSION_KEY);
  } catch {
    // Ignore storage cleanup errors
  }
}
