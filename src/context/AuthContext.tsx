import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import {
  apiRegistry,
  hydrateAuthToken,
  setAuthToken,
  type LoginHotelSummary,
} from "../api";

export type UserRole =
  | "superadmin"
  | "owner"
  | "manager"
  | "receptionist"
  | "billing"
  | "waiter"
  | "chef"
  | "guest";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  jti?: string;
  hotelId?: string;
  hotelSlug?: string;
  property?: string;
  hotel?: LoginHotelSummary | null;
  hotels?: LoginHotelSummary[];
  expiresAt?: number;
}

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isHydrated: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  signup: (payload: {
    name: string;
    email: string;
    password: string;
  }) => Promise<string | undefined>;
  logout: () => Promise<string | undefined>;
  updateProfile: (patch: Partial<AuthUser>) => void;
  switchRole: (role: UserRole) => void;
}

const STORAGE_KEY = "socialdine_auth_user_v1";
const SESSION_TTL_MS = 20 * 60 * 60 * 1000;

async function readStoredRaw(): Promise<string | null> {
  try {
    if (Platform.OS === "web") {
      return await AsyncStorage.getItem(STORAGE_KEY);
    }
    return await SecureStore.getItemAsync(STORAGE_KEY);
  } catch {
    return null;
  }
}

async function writeStoredRaw(value: string | null): Promise<void> {
  try {
    if (Platform.OS === "web") {
      if (value) await AsyncStorage.setItem(STORAGE_KEY, value);
      else await AsyncStorage.removeItem(STORAGE_KEY);
      return;
    }
    if (value) await SecureStore.setItemAsync(STORAGE_KEY, value);
    else await SecureStore.deleteItemAsync(STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

const VALID_ROLES = new Set<UserRole>([
  "superadmin",
  "owner",
  "manager",
  "receptionist",
  "billing",
  "waiter",
  "chef",
  "guest",
]);

function normalizeAuthRole(raw?: unknown): UserRole {
  if (typeof raw !== "string") return "guest";
  const normalized = raw.trim().toLowerCase();
  if (normalized === "biller") return "billing";
  if (VALID_ROLES.has(normalized as UserRole)) {
    return normalized as UserRole;
  }
  return "guest";
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);

  const persist = useCallback((next: AuthUser | null) => {
    setUser(next);
    void writeStoredRaw(next ? JSON.stringify(next) : null);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      await hydrateAuthToken();
      const raw = await readStoredRaw();
      if (!active) return;

      if (raw) {
        try {
          const parsed = JSON.parse(raw) as AuthUser;
          const isValid =
            parsed?.email &&
            (!parsed.expiresAt || Date.now() < parsed.expiresAt);
          if (isValid) {
            setUser({
              ...parsed,
              role: normalizeAuthRole(parsed.role),
            });
          } else {
            setAuthToken(null);
            await writeStoredRaw(null);
          }
        } catch {
          setAuthToken(null);
          await writeStoredRaw(null);
        }
      }

      if (active) setIsHydrated(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(
    async (email: string, password: string): Promise<AuthUser> => {
      const res = await apiRegistry.auth.login({ email, password });
      const data = res.data;
      if (data.token) {
        setAuthToken(data.token);
      }
      const rawUser = data.user ?? {};
      const ttlMs =
        typeof data.expiresInSeconds === "number" && data.expiresInSeconds > 0
          ? data.expiresInSeconds * 1000
          : SESSION_TTL_MS;
      const expiresAt = data.expiresAt
        ? Date.parse(data.expiresAt) || Date.now() + ttlMs
        : Date.now() + ttlMs;

      const primaryHotel = data.hotel ?? data.hotels?.[0] ?? null;
      const allHotels =
        Array.isArray(data.hotels) && data.hotels.length > 0
          ? data.hotels
          : primaryHotel
            ? [primaryHotel]
            : [];

      const nextUser: AuthUser = {
        id: String(rawUser.id ?? `usr-${Date.now()}`),
        name: String(rawUser.name ?? email.split("@")[0]),
        email: String(rawUser.email ?? email),
        role: normalizeAuthRole(data.role ?? rawUser.role),
        jti: data.jti,
        hotelId:
          primaryHotel?.id ??
          (typeof rawUser.hotelId === "string" ? rawUser.hotelId : undefined),
        hotelSlug:
          primaryHotel?.slug ??
          data.hotelSlug ??
          (typeof rawUser.hotelSlug === "string"
            ? rawUser.hotelSlug
            : undefined),
        property: primaryHotel?.name,
        hotel: primaryHotel,
        hotels: allHotels,
        expiresAt,
      };
      persist(nextUser);
      return nextUser;
    },
    [persist]
  );

  const signup = useCallback(
    async (payload: { name: string; email: string; password: string }) => {
      const res = await apiRegistry.auth.signup({
        name: payload.name,
        email: payload.email,
        password: payload.password,
      });
      return res.message;
    },
    []
  );

  const logout = useCallback(async () => {
    let message: string | undefined;
    try {
      const res = await apiRegistry.auth.logout();
      message = res.message;
    } catch {
      // proceed with local sign-out even if server is unreachable
    } finally {
      setAuthToken(null);
      persist(null);
    }
    return message;
  }, [persist]);

  const updateProfile = useCallback((patch: Partial<AuthUser>) => {
    setUser((prev) => {
      if (!prev) return prev;
      // Never allow profile edits to mutate RBAC role
      const { role: _ignoredRole, ...safePatch } = patch;
      const next = { ...prev, ...safePatch };
      void writeStoredRaw(JSON.stringify(next));
      return next;
    });
  }, []);

  const switchRole = useCallback((_role: UserRole) => {
    // RBAC lock: role changes must come strictly from backend authentication.
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isHydrated,
        login,
        signup,
        logout,
        updateProfile,
        switchRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
