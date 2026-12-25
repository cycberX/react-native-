import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Lightweight cross-platform storage with synchronous in-memory cache
 * backed by AsyncStorage (works identically on iOS, Android, and Web).
 */
const memoryCache = new Map<string, string>();

export function storageGet(key: string): string | null {
  if (memoryCache.has(key)) {
    return memoryCache.get(key) ?? null;
  }
  try {
    if (typeof localStorage !== 'undefined') {
      const value = localStorage.getItem(key);
      if (value !== null) memoryCache.set(key, value);
      return value;
    }
  } catch {
    // ignore web storage errors
  }
  return null;
}

export function storageSet(key: string, value: string): void {
  memoryCache.set(key, value);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, value);
    }
  } catch {
    // ignore web storage errors
  }
  void AsyncStorage.setItem(key, value).catch(() => {});
}

export function storageRemove(key: string): void {
  memoryCache.delete(key);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(key);
    }
  } catch {
    // ignore web storage errors
  }
  void AsyncStorage.removeItem(key).catch(() => {});
}

export async function hydrateStorageKeys(keys: string[]): Promise<void> {
  try {
    const entries = await AsyncStorage.multiGet(keys);
    for (const [key, value] of entries) {
      if (value !== null) {
        memoryCache.set(key, value);
      }
    }
  } catch {
    // ignore hydration errors
  }
}
