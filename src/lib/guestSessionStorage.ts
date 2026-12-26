import type { GuestSessionRecord } from "../api/registry";
import type { TableOrderStatus } from "./tableStatus";
import { getOrCreateDeviceId } from "./tableSession";
import { storageGet, storageRemove, storageSet } from "./storage";

/** 2-hour retention window for persisted session details across refreshes */
export const SESSION_TTL_MS = 2 * 60 * 60 * 1000;

export interface StoredGuestSessionAuth {
  sessionId: string;
  apiKey: string;
  hotelSlug: string;
  hotelId?: string;
  tableNo?: string | null;
  deviceId: string;
  createdAt: number;
}

interface CachedPayload<T> {
  savedAt: number;
  data: T;
}

const ACTIVE_GUEST_SESSION_KEY = "socialdine_active_guest_session_v1";
const GUEST_SESSIONS_MAP_KEY = "socialdine_guest_sessions_by_scope_v1";
const ACTIVE_GUEST_SESSION_DATA_KEY = "socialdine_active_guest_session_data_v1";
const STAFF_GUEST_SESSIONS_CACHE_KEY = "socialdine_staff_guest_sessions_cache_v1";

function isFresh(timestamp: number | undefined | null): boolean {
  if (!timestamp || !Number.isFinite(timestamp)) return false;
  return Date.now() - timestamp <= SESSION_TTL_MS;
}

function scopeKey(hotelKey: string, tableNo?: string | null): string {
  return `${hotelKey.trim().toLowerCase()}::${(tableNo ?? "default").trim().toLowerCase()}`;
}

export function loadGuestSessionAuthMap(): Record<string, StoredGuestSessionAuth> {
  try {
    const raw = storageGet(GUEST_SESSIONS_MAP_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, StoredGuestSessionAuth>;
    if (!parsed || typeof parsed !== "object") return {};
    const valid: Record<string, StoredGuestSessionAuth> = {};
    let pruned = false;
    for (const [k, v] of Object.entries(parsed)) {
      if (v?.sessionId && v?.apiKey && isFresh(v.createdAt)) {
        valid[k] = v;
      } else {
        pruned = true;
      }
    }
    if (pruned) {
      storageSet(GUEST_SESSIONS_MAP_KEY, JSON.stringify(valid));
    }
    return valid;
  } catch {
    return {};
  }
}

export function saveGuestSessionAuth(
  info: Omit<StoredGuestSessionAuth, "deviceId" | "createdAt"> & {
    deviceId?: string;
    createdAt?: number;
  }
): StoredGuestSessionAuth {
  const deviceId = getOrCreateDeviceId();
  const record: StoredGuestSessionAuth = {
    sessionId: info.sessionId,
    apiKey: info.apiKey,
    hotelSlug: info.hotelSlug,
    hotelId: info.hotelId,
    tableNo: info.tableNo ?? null,
    deviceId: info.deviceId ?? deviceId,
    createdAt: info.createdAt ?? Date.now(),
  };

  try {
    storageSet(ACTIVE_GUEST_SESSION_KEY, JSON.stringify(record));
    const map = loadGuestSessionAuthMap();
    const key = scopeKey(record.hotelSlug || record.hotelId || "hotel", record.tableNo);
    map[key] = record;
    storageSet(GUEST_SESSIONS_MAP_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }

  return record;
}

export function getActiveGuestSessionAuth(): StoredGuestSessionAuth | null {
  try {
    const raw = storageGet(ACTIVE_GUEST_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredGuestSessionAuth;
    if (!parsed?.sessionId || !parsed?.apiKey) return null;
    if (!isFresh(parsed.createdAt)) {
      storageRemove(ACTIVE_GUEST_SESSION_KEY);
      storageRemove(ACTIVE_GUEST_SESSION_DATA_KEY);
      return null;
    }
    // Enforce device binding: only return sessions created on this device
    const currentDeviceId = getOrCreateDeviceId();
    if (parsed.deviceId && parsed.deviceId !== currentDeviceId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function findGuestSessionAuth(
  hotelKey: string,
  tableNo?: string | null
): StoredGuestSessionAuth | null {
  if (!hotelKey) return getActiveGuestSessionAuth();
  const map = loadGuestSessionAuthMap();
  const entry = map[scopeKey(hotelKey, tableNo)];
  if (entry?.sessionId && entry?.apiKey && isFresh(entry.createdAt)) {
    const currentDeviceId = getOrCreateDeviceId();
    if (!entry.deviceId || entry.deviceId === currentDeviceId) {
      return entry;
    }
  }
  return null;
}

export function saveActiveGuestSessionData(session: GuestSessionRecord | null): void {
  try {
    if (!session) {
      storageRemove(ACTIVE_GUEST_SESSION_DATA_KEY);
      return;
    }
    const payload: CachedPayload<GuestSessionRecord> = {
      savedAt: Date.now(),
      data: session,
    };
    storageSet(ACTIVE_GUEST_SESSION_DATA_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage errors
  }
}

export function loadActiveGuestSessionData(): GuestSessionRecord | null {
  try {
    const raw = storageGet(ACTIVE_GUEST_SESSION_DATA_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedPayload<GuestSessionRecord>;
    if (!parsed?.data || !isFresh(parsed.savedAt)) {
      storageRemove(ACTIVE_GUEST_SESSION_DATA_KEY);
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

export function saveStaffGuestSessionsCache(sessions: GuestSessionRecord[]): void {
  try {
    const payload: CachedPayload<GuestSessionRecord[]> = {
      savedAt: Date.now(),
      data: sessions,
    };
    storageSet(STAFF_GUEST_SESSIONS_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage errors
  }
}

export function loadStaffGuestSessionsCache(): GuestSessionRecord[] {
  try {
    const raw = storageGet(STAFF_GUEST_SESSIONS_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CachedPayload<GuestSessionRecord[]>;
    if (!Array.isArray(parsed?.data) || !isFresh(parsed.savedAt)) {
      storageRemove(STAFF_GUEST_SESSIONS_CACHE_KEY);
      return [];
    }
    return parsed.data;
  } catch {
    return [];
  }
}

export function clearGuestSessionAuth(sessionId?: string): void {
  try {
    const active = getActiveGuestSessionAuth();
    if (!sessionId || active?.sessionId === sessionId) {
      storageRemove(ACTIVE_GUEST_SESSION_KEY);
      storageRemove(ACTIVE_GUEST_SESSION_DATA_KEY);
    }
    if (sessionId) {
      const map = loadGuestSessionAuthMap();
      let changed = false;
      for (const [key, val] of Object.entries(map)) {
        if (val?.sessionId === sessionId) {
          delete map[key];
          changed = true;
        }
      }
      if (changed) {
        storageSet(GUEST_SESSIONS_MAP_KEY, JSON.stringify(map));
      }
    } else {
      storageRemove(GUEST_SESSIONS_MAP_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

/**
 * Clears ONLY guest session auth, cached guest session details, and guest orders cache.
 * Never touches staff auth tokens, user info, or staff session caches.
 */
export function clearAllGuestCache(): void {
  try {
    storageRemove(ACTIVE_GUEST_SESSION_KEY);
    storageRemove(GUEST_SESSIONS_MAP_KEY);
    storageRemove(ACTIVE_GUEST_SESSION_DATA_KEY);
    storageRemove("socialdine_guest_orders_v2");
  } catch {
    // ignore storage errors
  }
}

export function pruneExpiredSessionStorage(): boolean {
  let removedAny = false;
  try {
    const activeRaw = storageGet(ACTIVE_GUEST_SESSION_KEY);
    if (activeRaw) {
      const parsed = JSON.parse(activeRaw) as StoredGuestSessionAuth;
      if (!isFresh(parsed?.createdAt)) {
        storageRemove(ACTIVE_GUEST_SESSION_KEY);
        storageRemove(ACTIVE_GUEST_SESSION_DATA_KEY);
        removedAny = true;
      }
    }

    const activeDataRaw = storageGet(ACTIVE_GUEST_SESSION_DATA_KEY);
    if (activeDataRaw) {
      const parsed = JSON.parse(activeDataRaw) as CachedPayload<GuestSessionRecord>;
      if (!isFresh(parsed?.savedAt)) {
        storageRemove(ACTIVE_GUEST_SESSION_DATA_KEY);
        removedAny = true;
      }
    }

    const staffRaw = storageGet(STAFF_GUEST_SESSIONS_CACHE_KEY);
    if (staffRaw) {
      const parsed = JSON.parse(staffRaw) as CachedPayload<GuestSessionRecord[]>;
      if (!isFresh(parsed?.savedAt)) {
        storageRemove(STAFF_GUEST_SESSIONS_CACHE_KEY);
        removedAny = true;
      }
    }

    // Also prunes expired entries inside map
    loadGuestSessionAuthMap();
  } catch {
    // ignore storage errors
  }
  return removedAny;
}

/**
 * Normalizes table numbers like "T-01", "t1", "Table 01", "01", "1" into "T-01"
 */
export function normalizeTableCode(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const match = trimmed.match(/^(?:table\s*|t[-\s]?)?(\d+)$/i);
  if (match) {
    const num = String(parseInt(match[1], 10)).padStart(2, "0");
    return `T-${num}`;
  }
  return trimmed.toUpperCase();
}

/**
 * Maps an active guest session's state directly to a live table status.
 */
export function deriveTableStatusFromSession(
  session: GuestSessionRecord
): TableOrderStatus {
  if (session.sessionStatus === "closed") return "available";
  const callReason = (session.waiterCall?.reason || "").toLowerCase();
  if (
    session.waiterCall?.status === "pending" &&
    (callReason.includes("bill") || callReason.includes("check") || callReason.includes("pay"))
  ) {
    return "bill_requested";
  }
  switch (session.orderStatus) {
    case "ordered":
    case "items_added":
      return "ordered";
    case "preparing":
    case "ready":
      return "preparing";
    case "served":
    case "completed":
      return "dining";
    case "rejected":
    case "cancelled":
      return "occupied";
    case "pending":
    default:
      return "occupied";
  }
}
