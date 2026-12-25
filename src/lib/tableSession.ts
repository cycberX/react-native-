import { storageGet, storageSet } from "./storage";

export interface TableSessionPayload {
  tableId: string;
  sessionId: string;
  deviceId: string;
  createdAt: number;
}

const DEVICE_ID_KEY = "socialdine_device_id_v1";
const TABLE_SESSION_KEY = "socialdine_table_session_v1";
const SESSION_SECRET = "socialdine-table-session-aes-gcm-v1";

function generateRandomId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase()}`;
  }
  const rand = Math.random().toString(36).slice(2, 14).toUpperCase();
  return `${prefix}-${rand}`;
}

export function getOrCreateDeviceId(): string {
  try {
    const existing = storageGet(DEVICE_ID_KEY);
    if (existing && existing.trim().length > 0) {
      return existing;
    }
    const created = generateRandomId("DEV");
    storageSet(DEVICE_ID_KEY, created);
    return created;
  } catch {
    return generateRandomId("DEV");
  }
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function deriveAesKey(): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const origin =
    typeof window !== "undefined" && window.location?.origin
      ? window.location.origin
      : "react-native";
  const seed = `${SESSION_SECRET}:${origin}`;
  const hash = await crypto.subtle.digest("SHA-256", encoder.encode(seed));
  return crypto.subtle.importKey("raw", hash, { name: "AES-GCM" }, false, [
    "encrypt",
    "decrypt",
  ]);
}

export async function encryptTableSession(
  payload: TableSessionPayload
): Promise<string> {
  const json = JSON.stringify(payload);
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const key = await deriveAesKey();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encoded = new TextEncoder().encode(json);
    const encrypted = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      encoded
    );
    return `v1.${bytesToBase64(iv)}.${bytesToBase64(new Uint8Array(encrypted))}`;
  }
  return `b1.${btoa(unescape(encodeURIComponent(json)))}`;
}

export async function decryptTableSession(
  token: string
): Promise<TableSessionPayload | null> {
  try {
    if (token.startsWith("v1.") && typeof crypto !== "undefined" && crypto.subtle) {
      const parts = token.split(".");
      if (parts.length !== 3) return null;
      const iv = base64ToBytes(parts[1]);
      const data = base64ToBytes(parts[2]);
      const key = await deriveAesKey();
      const decrypted = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: iv.buffer as ArrayBuffer },
        key,
        data.buffer as ArrayBuffer
      );
      const json = new TextDecoder().decode(decrypted);
      return JSON.parse(json) as TableSessionPayload;
    }
    if (token.startsWith("b1.")) {
      const json = decodeURIComponent(escape(atob(token.slice(3))));
      return JSON.parse(json) as TableSessionPayload;
    }
    return null;
  } catch {
    return null;
  }
}

export async function getOrCreateTableSession(
  tableId: string
): Promise<TableSessionPayload> {
  const cleanTableId = tableId.trim() || "GUEST";
  const deviceId = getOrCreateDeviceId();

  try {
    const stored = storageGet(TABLE_SESSION_KEY);
    if (stored) {
      const decrypted = await decryptTableSession(stored);
      if (
        decrypted &&
        decrypted.tableId === cleanTableId &&
        decrypted.deviceId === deviceId &&
        decrypted.sessionId
      ) {
        return decrypted;
      }
    }
  } catch {
    // ignore storage read errors and generate a fresh session
  }

  const nextSession: TableSessionPayload = {
    tableId: cleanTableId,
    sessionId: generateRandomId("SES"),
    deviceId,
    createdAt: Date.now(),
  };

  try {
    const encrypted = await encryptTableSession(nextSession);
    storageSet(TABLE_SESSION_KEY, encrypted);
  } catch {
    // ignore storage write errors
  }

  return nextSession;
}
