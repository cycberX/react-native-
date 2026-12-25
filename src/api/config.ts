const DEFAULT_BASE_URL = "https://socialdine-backend.onrender.com";

const RAW_BASE_URL =
  (process.env.EXPO_PUBLIC_API_URL as string | undefined) || DEFAULT_BASE_URL;
const RAW_API_KEY = (process.env.EXPO_PUBLIC_API_KEY as string | undefined) ?? "";

const NORMALIZED_BASE_URL = RAW_BASE_URL.replace(/\/+$/, "");
const WS_BASE_URL = NORMALIZED_BASE_URL.replace(/^http/i, "ws");

export const API_CONFIG = {
  /** Single source of truth for the backend API URL */
  baseUrl: NORMALIZED_BASE_URL,
  /** WebSocket endpoint URL (ws:// or wss://) matching the API host */
  wsUrl: `${WS_BASE_URL}/ws`,
  /** Optional public API key for protected endpoints (x-api-key) */
  apiKey: RAW_API_KEY.trim(),
  get hasApiKey(): boolean {
    return this.apiKey.length > 0;
  },
  docsUrl: `${NORMALIZED_BASE_URL}/docs`,
  openApiJsonUrl: `${NORMALIZED_BASE_URL}/docs/json`,
} as const;
