import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { API_CONFIG } from "./config";

export class ApiError extends Error {
  status: number;
  data?: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

export function extractApiMessage(payload: unknown, fallback: string): string {
  if (typeof payload === "string" && payload.trim().length > 0) {
    return payload.trim();
  }

  if (typeof payload === "object" && payload !== null) {
    const obj = payload as {
      message?: unknown;
      detail?: unknown;
      error?:
        | string
        | {
            message?: unknown;
            details?: Array<{ field?: unknown; message?: unknown }>;
          };
    };

    if (typeof obj.error === "object" && obj.error !== null) {
      if (
        Array.isArray(obj.error.details) &&
        obj.error.details.length > 0 &&
        typeof obj.error.details[0]?.message === "string"
      ) {
        return obj.error.details
          .filter((d) => typeof d?.message === "string")
          .map((d) =>
            typeof d.field === "string" && d.field.length > 0
              ? `${d.field}: ${d.message}`
              : String(d.message)
          )
          .join(", ");
      }
      if (typeof obj.error.message === "string" && obj.error.message.trim()) {
        return obj.error.message.trim();
      }
    }

    if (typeof obj.error === "string" && obj.error.trim()) {
      return obj.error.trim();
    }
    if (typeof obj.message === "string" && obj.message.trim()) {
      return obj.message.trim();
    }
    if (typeof obj.detail === "string" && obj.detail.trim()) {
      return obj.detail.trim();
    }
  }

  return fallback;
}

export function getApiErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError) {
    return err.message;
  }
  if (err instanceof Error && err.message.trim().length > 0) {
    return err.message;
  }
  return fallback;
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
  headers?: Record<string, string>;
  /** Set false for public endpoints that should never send an API key */
  withApiKey?: boolean;
  /** Set false for endpoints that don't require a Bearer token */
  withAuth?: boolean;
  signal?: AbortSignal;
}

const TOKEN_KEY = "socialdine_auth_token_v1";
let memoryAuthToken: string | null = null;

export async function hydrateAuthToken(): Promise<string | null> {
  try {
    const token =
      Platform.OS === "web"
        ? await AsyncStorage.getItem(TOKEN_KEY)
        : await SecureStore.getItemAsync(TOKEN_KEY);
    memoryAuthToken = token;
    return token;
  } catch {
    return null;
  }
}

export function getAuthToken(): string | null {
  return memoryAuthToken;
}

export function setAuthToken(token: string | null): void {
  memoryAuthToken = token;
  if (Platform.OS === "web") {
    if (token) {
      void AsyncStorage.setItem(TOKEN_KEY, token).catch(() => {});
    } else {
      void AsyncStorage.removeItem(TOKEN_KEY).catch(() => {});
    }
    return;
  }
  if (token) {
    void SecureStore.setItemAsync(TOKEN_KEY, token).catch(() => {});
  } else {
    void SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
  }
}

function buildUrl(
  path: string,
  query?: RequestOptions["query"]
): string {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const url = new URL(`${API_CONFIG.baseUrl}${cleanPath}`);

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }

  return url.toString();
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const {
    method = "GET",
    body,
    query,
    headers: customHeaders = {},
    withApiKey = true,
    withAuth = true,
    signal,
  } = options;

  const headers: Record<string, string> = {
    Accept: "application/json",
    ...customHeaders,
  };

  if (body !== undefined && !(body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  // Attach API key only if enabled and configured
  if (withApiKey && API_CONFIG.hasApiKey) {
    headers["x-api-key"] = API_CONFIG.apiKey;
  }

  // Attach Bearer token if enabled and present
  if (withAuth) {
    const token = getAuthToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const response = await fetch(buildUrl(path, query), {
    method,
    headers,
    body:
      body === undefined
        ? undefined
        : body instanceof FormData
          ? body
          : JSON.stringify(body),
    signal,
  });

  const contentType = response.headers.get("content-type") ?? "";
  const isJson = contentType.includes("application/json");
  const payload = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    const message = extractApiMessage(
      payload,
      `Request failed with status ${response.status}`
    );
    throw new ApiError(message, response.status, payload);
  }

  return payload as T;
}

export const apiClient = {
  get: <T>(path: string, options?: Omit<RequestOptions, "method" | "body">) =>
    apiRequest<T>(path, { ...options, method: "GET" }),
  post: <T>(
    path: string,
    body?: unknown,
    options?: Omit<RequestOptions, "method" | "body">
  ) => apiRequest<T>(path, { ...options, method: "POST", body }),
  put: <T>(
    path: string,
    body?: unknown,
    options?: Omit<RequestOptions, "method" | "body">
  ) => apiRequest<T>(path, { ...options, method: "PUT", body }),
  patch: <T>(
    path: string,
    body?: unknown,
    options?: Omit<RequestOptions, "method" | "body">
  ) => apiRequest<T>(path, { ...options, method: "PATCH", body }),
  delete: <T>(path: string, options?: Omit<RequestOptions, "method" | "body">) =>
    apiRequest<T>(path, { ...options, method: "DELETE" }),
};
