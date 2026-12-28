import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';

import { API_CONFIG } from '../api/config';
import { wsClient } from '../lib/wsClient';

export interface MaintenanceInfo {
  active: boolean;
  title?: string;
  message?: string;
  estimatedBackAt?: string;
}

export interface MaintenanceWarningInfo {
  visible: boolean;
  title?: string;
  message?: string;
  scheduledAt?: string;
  estimatedBackAt?: string;
}

interface SystemStatusContextValue {
  isOffline: boolean;
  maintenance: MaintenanceInfo;
  warning: MaintenanceWarningInfo;
  dismissWarning: () => void;
  recheck: () => Promise<void>;
}

const SystemStatusContext = createContext<SystemStatusContextValue | null>(null);

function parseString(v: unknown): string | undefined {
  return typeof v === 'string' && v.trim() ? v.trim() : undefined;
}

/**
 * Monitors backend connectivity & maintenance state strictly from the backend
 * (`/health/` response, HTTP 503 status, or WebSocket system events).
 * Never forces maintenance mode locally.
 */
export function SystemStatusProvider({ children }: { children: ReactNode }) {
  const [isOffline, setIsOffline] = useState(false);
  const [maintenance, setMaintenance] = useState<MaintenanceInfo>({ active: false });
  const [warning, setWarning] = useState<MaintenanceWarningInfo>({ visible: false });
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);

  const applyBackendPayload = useCallback(
    (payload: Record<string, unknown>, httpStatus: number) => {
      const mode = parseString(payload.mode)?.toLowerCase();
      const status = parseString(payload.status)?.toLowerCase();
      const isMaintenance =
        httpStatus === 503 ||
        payload.maintenance === true ||
        status === 'maintenance' ||
        mode === 'maintenance';

      if (isMaintenance) {
        setMaintenance({
          active: true,
          title: parseString(payload.maintenanceTitle) || parseString(payload.title),
          message:
            parseString(payload.maintenanceMessage) ||
            parseString(payload.message),
          estimatedBackAt:
            parseString(payload.estimatedBackAt) ||
            parseString(payload.maintenanceEndAt),
        });
        setWarning({ visible: false });
        return;
      }

      setMaintenance({ active: false });

      const hasWarning =
        payload.maintenanceWarning === true ||
        Boolean(payload.upcomingMaintenance) ||
        (payload.warning &&
          typeof payload.warning === 'object' &&
          (payload.warning as Record<string, unknown>).type === 'maintenance');

      if (hasWarning) {
        const wObj =
          (payload.upcomingMaintenance as Record<string, unknown> | undefined) ||
          (payload.warning as Record<string, unknown> | undefined) ||
          payload;
        const msg =
          parseString(wObj.message) ||
          parseString(payload.maintenanceMessage) ||
          'Scheduled maintenance is coming up soon.';
        const sched =
          parseString(wObj.scheduledAt) ||
          parseString(payload.maintenanceStartAt) ||
          parseString(payload.scheduledAt);
        const end =
          parseString(wObj.estimatedBackAt) ||
          parseString(payload.estimatedBackAt) ||
          parseString(payload.maintenanceEndAt);
        const key = `${sched ?? ''}|${msg}`;
        if (dismissedKey !== key) {
          setWarning({
            visible: true,
            title: parseString(wObj.title) || parseString(payload.maintenanceTitle),
            message: msg,
            scheduledAt: sched,
            estimatedBackAt: end,
          });
        }
      } else {
        setWarning({ visible: false });
      }
    },
    [dismissedKey]
  );

  const recheck = useCallback(async () => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);
    try {
      const headers: Record<string, string> = { Accept: 'application/json' };
      if (API_CONFIG.hasApiKey) {
        headers['x-api-key'] = API_CONFIG.apiKey;
      }
      const res = await fetch(`${API_CONFIG.baseUrl}/health/`, {
        method: 'GET',
        headers,
        signal: controller.signal,
      });
      setIsOffline(false);

      let data: Record<string, unknown> = {};
      try {
        data = (await res.json()) as Record<string, unknown>;
      } catch {
        data = {};
      }
      applyBackendPayload(data, res.status);
    } catch {
      setIsOffline(true);
    } finally {
      clearTimeout(timeout);
    }
  }, [applyBackendPayload]);

  // Check on startup and whenever app returns to foreground
  useEffect(() => {
    void recheck();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void recheck();
      }
    });
    return () => sub.remove();
  }, [recheck]);

  // Also accept backend-driven maintenance signals over WebSocket
  useEffect(() => {
    const off = wsClient.onAny((env) => {
      const data = ((env.data ?? env.payload) || {}) as Record<string, unknown>;
      if (env.event === 'system:maintenance') {
        applyBackendPayload({ ...data, maintenance: data.active !== false }, 200);
      } else if (env.event === 'system:maintenance_warning') {
        applyBackendPayload({ ...data, maintenanceWarning: data.active !== false }, 200);
      }
    });
    return off;
  }, [applyBackendPayload]);

  const dismissWarning = useCallback(() => {
    const key = `${warning.scheduledAt ?? ''}|${warning.message ?? ''}`;
    setDismissedKey(key);
    setWarning((prev) => ({ ...prev, visible: false }));
  }, [warning.scheduledAt, warning.message]);

  return (
    <SystemStatusContext.Provider
      value={{
        isOffline,
        maintenance,
        warning,
        dismissWarning,
        recheck,
      }}
    >
      {children}
    </SystemStatusContext.Provider>
  );
}

export function useSystemStatus() {
  const ctx = useContext(SystemStatusContext);
  if (!ctx) {
    throw new Error('useSystemStatus must be used within a SystemStatusProvider');
  }
  return ctx;
}
