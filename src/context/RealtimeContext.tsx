import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  apiRegistry,
  getAuthToken,
  type AddGuestOrderItemsRequest,
  type CreateGuestSessionRequest,
  type GuestOrderActionResponse,
  type GuestOrderStatus,
  type GuestSessionRecord,
  type ListGuestSessionsQuery,
  type PlaceGuestOrderRequest,
  type UpdateGuestOrderStatusRequest,
  type UpdateGuestPaymentStatusRequest,
  type UpdateGuestSessionRequest,
} from "../api";
import { Alert, AppState, Vibration } from "react-native";
import {
  clearAllGuestCache,
  clearGuestSessionAuth,
  deriveTableStatusFromSession,
  findGuestSessionAuth,
  getActiveGuestSessionAuth,
  loadActiveGuestSessionData,
  loadStaffGuestSessionsCache,
  normalizeTableCode,
  pruneExpiredSessionStorage,
  saveActiveGuestSessionData,
  saveGuestSessionAuth,
  saveStaffGuestSessionsCache,
  type StoredGuestSessionAuth,
} from "../lib/guestSessionStorage";
import {
  playLoudAlertSound,
  requestDeviceNotificationPermission,
  showDeviceNotification,
  unlockAlertAudio,
  type AlertSoundKind,
} from "../lib/alertSound";
import {
  initDeviceNotifications,
  presentOsNotification,
} from "../lib/pushNotifications";
import { getOrCreateDeviceId } from "../lib/tableSession";
import type { TableOrderStatus } from "../lib/tableStatus";
import {
  extractWsHotelSlug,
  extractWsOrder,
  extractWsSession,
  extractWsSessionId,
  wsClient,
  type WsConnectionStatus,
  type WsEnvelope,
} from "../lib/wsClient";
import { useAppData } from "./AppDataContext";
import { useAuth, type UserRole } from "./AuthContext";

const STAFF_ROLES = new Set<UserRole>([
  "superadmin",
  "owner",
  "manager",
  "receptionist",
  "billing",
  "waiter",
  "chef",
]);

function shouldNotifyRole(
  role: UserRole,
  event: string,
  orderStatus?: GuestOrderStatus
): boolean {
  switch (event) {
    case "guest_session:created":
    case "guest_session:updated":
    case "guest_session:expired":
    case "guest_session:unpaid_reminder":
      return (
        role === "owner" ||
        role === "manager" ||
        role === "receptionist" ||
        role === "waiter" ||
        role === "billing"
      );
    case "guest_order:created":
    case "guest_order:items_added":
      return (
        role === "chef" ||
        role === "waiter" ||
        role === "manager" ||
        role === "owner" ||
        role === "billing" ||
        role === "receptionist"
      );
    case "guest_order:status_changed":
      if (orderStatus === "preparing" || orderStatus === "rejected") {
        return role === "waiter" || role === "manager" || role === "owner" || role === "chef";
      }
      if (orderStatus === "ready") {
        return role === "waiter" || role === "manager" || role === "owner" || role === "chef";
      }
      if (orderStatus === "served" || orderStatus === "completed") {
        return role === "billing" || role === "manager" || role === "owner" || role === "waiter";
      }
      return (
        role === "chef" ||
        role === "waiter" ||
        role === "billing" ||
        role === "manager" ||
        role === "owner"
      );
    case "guest_payment:status_changed":
    case "guest_payment:paid":
    case "guest_bill:updated":
    case "guest_session:closed":
      return (
        role === "billing" ||
        role === "manager" ||
        role === "owner" ||
        role === "receptionist"
      );
    case "guest_session:deleted":
      return role === "manager" || role === "owner" || role === "superadmin";
    case "guest_waiter:called":
    case "guest_waiter:acknowledged":
      return (
        role === "waiter" ||
        role === "manager" ||
        role === "owner" ||
        role === "receptionist"
      );
    default:
      return false;
  }
}

export interface RealtimeNotification {
  id: string;
  title: string;
  description?: string;
  variant: "success" | "error" | "warning" | "info";
  timestamp: string;
  read: boolean;
}

interface RealtimeContextValue {
  deviceId: string;
  wsStatus: WsConnectionStatus;
  guestSessions: GuestSessionRecord[];
  guestSessionsLoading: boolean;
  liveTableStatusMap: Record<string, TableOrderStatus>;
  activeGuestSession: GuestSessionRecord | null;
  activeGuestAuth: StoredGuestSessionAuth | null;
  notifications: RealtimeNotification[];
  unreadCount: number;
  latestToast: RealtimeNotification | null;
  dismissToast: () => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;
  refreshGuestSessions: (query?: ListGuestSessionsQuery) => Promise<GuestSessionRecord[]>;
  connectGuestSession: (auth: StoredGuestSessionAuth) => void;
  ensureGuestSession: (params: CreateGuestSessionRequest) => Promise<{
    session: GuestSessionRecord;
    auth: StoredGuestSessionAuth;
  }>;
  refreshActiveGuestSession: (overrideAuth?: StoredGuestSessionAuth | null) => Promise<GuestSessionRecord | null>;
  placeGuestOrder: (
    sessionId: string,
    payload: PlaceGuestOrderRequest,
    guestApiKey?: string
  ) => Promise<GuestOrderActionResponse>;
  addGuestOrderItems: (
    sessionId: string,
    orderId: string,
    payload: AddGuestOrderItemsRequest
  ) => Promise<GuestOrderActionResponse>;
  updateGuestOrderStatus: (
    sessionId: string,
    orderId: string,
    payload: UpdateGuestOrderStatusRequest
  ) => Promise<GuestOrderActionResponse>;
  updateGuestPaymentStatus: (
    sessionId: string,
    payload: UpdateGuestPaymentStatusRequest
  ) => Promise<GuestSessionRecord>;
  updateGuestSession: (
    sessionId: string,
    payload: UpdateGuestSessionRequest
  ) => Promise<GuestSessionRecord>;
  closeGuestSession: (sessionId: string) => Promise<GuestSessionRecord>;
  deleteGuestSession: (sessionId: string) => Promise<void>;
  callWaiter: (
    sessionId: string,
    payload?: { reason?: string; note?: string },
    guestApiKey?: string
  ) => Promise<GuestSessionRecord>;
  acknowledgeWaiterCall: (sessionId: string) => Promise<GuestSessionRecord>;
  clearGuestSessionAndCache: () => void;
}

const RealtimeContext = createContext<RealtimeContextValue | null>(null);

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated } = useAuth();
  const { hotels, activeHotelId } = useAppData();
  const deviceId = useRef<string>(getOrCreateDeviceId()).current;

  const [wsStatus, setWsStatus] = useState<WsConnectionStatus>("idle");
  const [notifications, setNotifications] = useState<RealtimeNotification[]>([]);
  const [latestToast, setLatestToast] = useState<RealtimeNotification | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [guestSessions, setGuestSessions] = useState<GuestSessionRecord[]>(() =>
    loadStaffGuestSessionsCache()
  );
  const [guestSessionsLoading, setGuestSessionsLoading] = useState(false);
  const [activeGuestAuth, setActiveGuestAuth] = useState<StoredGuestSessionAuth | null>(
    () => getActiveGuestSessionAuth()
  );
  const [activeGuestSession, setActiveGuestSessionState] =
    useState<GuestSessionRecord | null>(() => loadActiveGuestSessionData());

  const setActiveGuestSession = useCallback((session: GuestSessionRecord | null) => {
    setActiveGuestSessionState(session);
    saveActiveGuestSessionData(session);
  }, []);

  const clearGuestSessionAndCache = useCallback(() => {
    // Strictly clear guest session & cache only — never affect staff auth/cache
    if (staffRef.current.isStaff) return;
    clearAllGuestCache();
    guestAuthRef.current = null;
    setActiveGuestAuth(null);
    setActiveGuestSessionState(null);
    wsClient.disconnect();
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setLatestToast(null);
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => (n.read ? n : { ...n, read: true })));
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const notifyDevice = useCallback(
    (
      sound: AlertSoundKind,
      opts: {
        variant: "success" | "error" | "warning" | "info";
        title: string;
        description?: string;
        isWaiterCall?: boolean;
        data?: Record<string, unknown>;
      }
    ) => {
      playLoudAlertSound(sound);
      showDeviceNotification(opts.title, opts.description);
      void presentOsNotification({
        kind: sound,
        title: opts.title,
        body: opts.description,
        isWaiterCall: opts.isWaiterCall,
        data: opts.data,
      });
      const entry: RealtimeNotification = {
        id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: opts.title,
        description: opts.description,
        variant: opts.variant,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        read: false,
      };
      setNotifications((prev) => [entry, ...prev].slice(0, 50));
      setLatestToast(entry);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => {
        setLatestToast(null);
      }, 4500);
      if (opts.variant === "error") {
        Alert.alert(opts.title, opts.description);
      }
    },
    []
  );

  // Initialize native OS notification channels & permissions
  useEffect(() => {
    void initDeviceNotifications();
  }, []);

  // Unlock loud alert audio & request browser notification permission on first user gesture (web only)
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.addEventListener !== "function") {
      return undefined;
    }
    const onGesture = () => {
      unlockAlertAudio();
      requestDeviceNotificationPermission();
    };
    window.addEventListener("pointerdown", onGesture, { once: true });
    window.addEventListener("keydown", onGesture, { once: true });
    return () => {
      window.removeEventListener("pointerdown", onGesture);
      window.removeEventListener("keydown", onGesture);
    };
  }, []);

  // Enforce 2-hour TTL: auto-prune expired session details on mount and every 60 seconds
  useEffect(() => {
    const checkExpiry = () => {
      const removed = pruneExpiredSessionStorage();
      if (removed) {
        if (!getActiveGuestSessionAuth()) {
          setActiveGuestAuth(null);
          setActiveGuestSessionState(null);
        }
        const cachedStaff = loadStaffGuestSessionsCache();
        if (cachedStaff.length === 0) {
          setGuestSessions([]);
        }
      }
    };
    checkExpiry();
    const timer = setInterval(checkExpiry, 60_000);
    return () => clearInterval(timer);
  }, []);

  // Track recent mutations initiated by THIS device to suppress duplicate WS echo toasts
  const selfEchoRef = useRef<Map<string, number>>(new Map());
  const markSelfEcho = useCallback((event: string, sessionId: string) => {
    const key = `${event}:${sessionId}`;
    selfEchoRef.current.set(key, Date.now() + 2500);
  }, []);

  const isSelfEcho = useCallback((event: string, sessionId: string): boolean => {
    const key = `${event}:${sessionId}`;
    const expiry = selfEchoRef.current.get(key);
    if (!expiry) return false;
    if (Date.now() > expiry) {
      selfEchoRef.current.delete(key);
      return false;
    }
    selfEchoRef.current.delete(key);
    return true;
  }, []);

  const activeHotel = hotels.find((h) => h.id === activeHotelId) ?? hotels[0];
  const staffHotelSlug = user?.hotelSlug || activeHotel?.slug || "";
  const staffHotelId = activeHotelId || user?.hotelId || activeHotel?.id || "";
  const isStaff = Boolean(isAuthenticated && user && STAFF_ROLES.has(user.role));

  const staffRef = useRef({
    isStaff,
    role: user?.role ?? "guest",
    hotelSlug: staffHotelSlug,
    hotelId: staffHotelId,
  });
  staffRef.current = {
    isStaff,
    role: user?.role ?? "guest",
    hotelSlug: staffHotelSlug,
    hotelId: staffHotelId,
  };

  const guestAuthRef = useRef<StoredGuestSessionAuth | null>(activeGuestAuth);
  guestAuthRef.current = activeGuestAuth;

  const upsertStaffSession = useCallback((session: GuestSessionRecord) => {
    setGuestSessions((prev) => {
      const idx = prev.findIndex((s) => s.sessionId === session.sessionId);
      const next =
        idx === -1
          ? [session, ...prev]
          : prev.map((item, i) => (i === idx ? session : item));
      saveStaffGuestSessionsCache(next);
      return next;
    });
  }, []);

  const removeStaffSession = useCallback((sessionId: string) => {
    setGuestSessions((prev) => {
      const next = prev.filter((s) => s.sessionId !== sessionId);
      saveStaffGuestSessionsCache(next);
      return next;
    });
  }, []);

  const refreshGuestSessions = useCallback(
    async (query?: ListGuestSessionsQuery): Promise<GuestSessionRecord[]> => {
      if (!staffRef.current.isStaff) return [];
      const hotelQuery: ListGuestSessionsQuery = {
        ...(staffRef.current.hotelId ? { hotelId: staffRef.current.hotelId } : {}),
        ...(staffRef.current.hotelSlug ? { hotelSlug: staffRef.current.hotelSlug } : {}),
        ...query,
      };
      setGuestSessionsLoading(true);
      try {
        const res = await apiRegistry.guestSessions.list(hotelQuery);
        const list = res.data?.sessions ?? [];
        setGuestSessions(list);
        saveStaffGuestSessionsCache(list);
        return list;
      } finally {
        setGuestSessionsLoading(false);
      }
    },
    []
  );

  const refreshActiveGuestSession = useCallback(
    async (overrideAuth?: StoredGuestSessionAuth | null): Promise<GuestSessionRecord | null> => {
      const auth = overrideAuth ?? guestAuthRef.current;
      if (!auth?.sessionId || !auth?.apiKey) return null;
      try {
        const res = await apiRegistry.guestSessions.getById(auth.sessionId, auth.apiKey);
        if (res.data) {
          setActiveGuestSession(res.data);
          return res.data;
        }
        return null;
      } catch {
        if (!staffRef.current.isStaff) {
          clearGuestSessionAndCache();
        }
        return null;
      }
    },
    [clearGuestSessionAndCache, setActiveGuestSession]
  );

  const connectGuestSession = useCallback((auth: StoredGuestSessionAuth) => {
    setActiveGuestAuth(auth);
    guestAuthRef.current = auth;
    if (!staffRef.current.isStaff) {
      wsClient.connectGuest(auth.sessionId, auth.apiKey);
    }
  }, []);

  // Device-scoped WS event handler
  const handleWsEvent = useCallback(
    (envelope: WsEnvelope) => {
      const event = envelope.event;
      const session = extractWsSession(envelope);
      const order = extractWsOrder(envelope);
      const sessionId = extractWsSessionId(envelope);
      const hotelSlug = extractWsHotelSlug(envelope);
      const staff = staffRef.current;
      const guestAuth = guestAuthRef.current;

      // 1. Update local reactive state strictly within scope
      if (session) {
        if (staff.isStaff) {
          if (!staff.hotelSlug || !session.hotelSlug || session.hotelSlug === staff.hotelSlug) {
            upsertStaffSession(session);
          }
        }
        if (guestAuth && session.sessionId === guestAuth.sessionId) {
          setActiveGuestSession(session);
        }
      } else if (
        (event === "guest_waiter:called" || event === "guest_waiter:acknowledged") &&
        sessionId
      ) {
        const envelopeData = (envelope.data ?? envelope.payload) as Record<string, unknown> | undefined;
        const incomingCall = envelopeData?.waiterCall as GuestSessionRecord["waiterCall"] | undefined;
        if (incomingCall && staff.isStaff) {
          setGuestSessions((prev) => {
            const exists = prev.some((s) => s.sessionId === sessionId);
            if (!exists) return prev;
            const next = prev.map((s) =>
              s.sessionId === sessionId ? { ...s, waiterCall: incomingCall } : s
            );
            saveStaffGuestSessionsCache(next);
            return next;
          });
        }
        if (incomingCall && guestAuth && sessionId === guestAuth.sessionId) {
          setActiveGuestSessionState((prev) => {
            if (!prev) return prev;
            const next = { ...prev, waiterCall: incomingCall };
            saveActiveGuestSessionData(next);
            return next;
          });
        }
        if (staff.isStaff) {
          void refreshGuestSessions().catch(() => {});
        }
      } else if (
        staff.isStaff &&
        (event.startsWith("guest_order:") ||
          event.startsWith("guest_payment:") ||
          event.startsWith("guest_bill:") ||
          event.startsWith("guest_waiter:") ||
          event === "guest_session:created" ||
          event === "guest_session:updated" ||
          event === "guest_session:closed" ||
          event === "guest_session:expired" ||
          event === "guest_session:unpaid_reminder")
      ) {
        // Fallback: if WS payload omitted the full session object, refetch from API
        // so live orders & table statuses always stay in sync with the server.
        void refreshGuestSessions().catch(() => {});
      }

      if (event === "guest_session:deleted" && sessionId) {
        if (staff.isStaff) {
          removeStaffSession(sessionId);
        }
        if (guestAuth && sessionId === guestAuth.sessionId) {
          setActiveGuestSession(null);
          clearGuestSessionAuth(sessionId);
          setActiveGuestAuth(null);
        }
      }

      // 2. Skip notifications for lifecycle/echo/non-user events
      if (
        event === "connected" ||
        event === "pong" ||
        event === "joined" ||
        event === "left" ||
        event === "guest_session:connected" ||
        event === "guest_session:disconnected" ||
        event === "error"
      ) {
        return;
      }

      if (sessionId && isSelfEcho(event, sessionId)) {
        return;
      }

      const tableText = session?.tableNo ? `Table ${session.tableNo}` : "Guest session";
      const orderNo = order?.orderNo || session?.orderNo || "";

      // 3. Guest device notification: ONLY for this device's active sessionId
      if (!staff.isStaff) {
        if (!guestAuth || !sessionId || sessionId !== guestAuth.sessionId) {
          return;
        }
        if (event === "guest_order:status_changed" && order) {
          const isError = order.status === "rejected" || order.status === "cancelled";
          notifyDevice(isError ? "alert" : "status", {
            variant: isError ? "error" : order.status === "ready" || order.status === "served" ? "success" : "info",
            title: `Order ${order.orderNo} · ${order.status}`,
            description: order.rejectionReason || `Your order status updated to ${order.status}.`,
          });
        } else if (event === "guest_order:items_added" && order) {
          notifyDevice("info", {
            variant: "info",
            title: `Items added to ${order.orderNo}`,
            description: "Your order has been updated.",
          });
        } else if (event === "guest_payment:status_changed" && session) {
          notifyDevice("payment", {
            variant: session.paymentStatus === "paid" ? "success" : "info",
            title: `Payment status · ${session.paymentStatus}`,
            description: session.paymentNote || undefined,
          });
        } else if (event === "guest_session:closed") {
          notifyDevice("info", {
            variant: "info",
            title: "Session closed",
            description: "Thank you for dining with us.",
          });
        }
        return;
      }

      // 4. Staff device notification: ONLY for this device's hotelSlug & role
      if (staff.hotelSlug && hotelSlug && hotelSlug !== staff.hotelSlug) {
        return;
      }
      if (!shouldNotifyRole(staff.role, event, order?.status)) {
        return;
      }

      switch (event) {
        case "guest_session:created":
          notifyDevice("info", {
            variant: "info",
            title: `New guest session · ${tableText}`,
            description: session?.guestName || "Guest checked in.",
            data: { event, sessionId },
          });
          break;
        case "guest_session:updated":
          notifyDevice("info", {
            variant: "info",
            title: `Session updated · ${tableText}`,
            description: session?.guestName || "Guest session details updated.",
            data: { event, sessionId },
          });
          break;
        case "guest_session:expired":
          notifyDevice("alert", {
            variant: "warning",
            title: `Session expired · ${tableText}`,
            description: "Session timed out or cleared.",
            data: { event, sessionId },
          });
          break;
        case "guest_session:unpaid_reminder":
          notifyDevice("alert", {
            variant: "warning",
            title: `Unpaid Reminder · ${tableText}`,
            description: session?.totalAmount
              ? `Unpaid bill of ₹${session.totalAmount} active for over 2 hours.`
              : "Active unpaid session needs attention before auto-expiry.",
            data: { event, sessionId },
          });
          break;
        case "guest_order:created":
          notifyDevice("order", {
            variant: "warning",
            title: `Order placed ${orderNo}`.trim(),
            description: `${tableText}${order ? ` · ${order.items.length} item(s)` : ""}`,
            data: { event, sessionId, orderNo },
          });
          break;
        case "guest_order:items_added":
          notifyDevice("order", {
            variant: "info",
            title: `Items added · ${orderNo}`.trim(),
            description: `${tableText}${order?.additionalItemsCount ? ` · +${order.additionalItemsCount} item(s)` : ""}`,
            data: { event, sessionId, orderNo },
          });
          break;
        case "guest_order:status_changed": {
          const isError =
            order?.status === "rejected" || order?.status === "cancelled";
          notifyDevice(isError ? "alert" : "status", {
            variant: isError
              ? "error"
              : order?.status === "ready" || order?.status === "served"
                ? "success"
                : "info",
            title: `${orderNo || "Order"} → ${order?.status ?? session?.orderStatus ?? "updated"}`,
            description: order?.rejectionReason || tableText,
            data: { event, sessionId, orderNo },
          });
          break;
        }
        case "guest_payment:status_changed":
          notifyDevice("payment", {
            variant: session?.paymentStatus === "paid" ? "success" : "info",
            title: `Payment ${session?.paymentStatus ?? "updated"} · ${tableText}`,
            description: session?.paymentNote || undefined,
            data: { event, sessionId },
          });
          break;
        case "guest_payment:paid":
          notifyDevice("payment", {
            variant: "success",
            title: `Payment received · ${tableText}`,
            description: session?.totalAmount ? `₹${session.totalAmount}` : "Bill settled.",
            data: { event, sessionId },
          });
          break;
        case "guest_bill:updated":
          notifyDevice("payment", {
            variant: "info",
            title: `Bill updated · ${tableText}`,
            description: session?.totalAmount
              ? `Updated total: ₹${session.totalAmount}`
              : "Custom charge or discount updated.",
            data: { event, sessionId },
          });
          break;
        case "guest_session:closed":
          notifyDevice("info", {
            variant: "info",
            title: `Session closed · ${tableText}`,
            data: { event, sessionId },
          });
          break;
        case "guest_session:deleted":
          notifyDevice("alert", {
            variant: "warning",
            title: "Guest session deleted",
            description: sessionId || undefined,
            data: { event, sessionId },
          });
          break;
        case "guest_waiter:called": {
          const envelopeData = (envelope.data ?? envelope.payload) as Record<string, unknown> | undefined;
          const callObj = envelopeData?.waiterCall as { reason?: string; note?: string } | undefined;
          notifyDevice("order", {
            variant: "warning",
            title: `Waiter called · ${tableText}`,
            description:
              callObj?.reason ||
              session?.waiterCall?.reason ||
              session?.guestName ||
              "Guest requested assistance.",
            isWaiterCall: true,
            data: { event, sessionId },
          });
          break;
        }
        case "guest_waiter:acknowledged":
          notifyDevice("info", {
            variant: "success",
            title: `Call acknowledged · ${tableText}`,
            data: { event, sessionId },
          });
          break;
      }
    },
    [isSelfEcho, notifyDevice, refreshGuestSessions, removeStaffSession, setActiveGuestSession, upsertStaffSession]
  );

  // Subscribe to WS status and events
  useEffect(() => {
    const offStatus = wsClient.onStatusChange((next) => {
      setWsStatus(next);
      if (next === "connected" && staffRef.current.isStaff) {
        void refreshGuestSessions().catch(() => {});
      }
    });
    const offAny = wsClient.onAny(handleWsEvent);
    return () => {
      offStatus();
      offAny();
    };
  }, [handleWsEvent, refreshGuestSessions]);

  // Keep WebSocket healthy across background/foreground transitions without 3rd-party push
  useEffect(() => {
    const sub = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        const token = getAuthToken();
        if (staffRef.current.isStaff && token) {
          if (wsClient.getConnectionStatus() !== "connected") {
            wsClient.connectStaff(token);
          }
          void refreshGuestSessions().catch(() => {});
        } else if (guestAuthRef.current?.sessionId && guestAuthRef.current?.apiKey) {
          if (wsClient.getConnectionStatus() !== "connected") {
            wsClient.connectGuest(
              guestAuthRef.current.sessionId,
              guestAuthRef.current.apiKey
            );
          }
        }
      }
    });
    return () => sub.remove();
  }, [refreshGuestSessions]);

  // Connect Staff WS or Guest WS depending on auth state
  useEffect(() => {
    const token = getAuthToken();
    if (isStaff && token) {
      wsClient.connectStaff(token);
      refreshGuestSessions().catch(() => {});
      return () => {
        wsClient.disconnect();
      };
    }

    if (!isStaff && activeGuestAuth?.sessionId && activeGuestAuth?.apiKey) {
      wsClient.connectGuest(activeGuestAuth.sessionId, activeGuestAuth.apiKey);
      refreshActiveGuestSession(activeGuestAuth).catch(() => {});
      return () => {
        wsClient.disconnect();
      };
    }

    wsClient.disconnect();
    return undefined;
  }, [
    isStaff,
    user?.id,
    staffHotelSlug,
    activeGuestAuth?.sessionId,
    activeGuestAuth?.apiKey,
    refreshGuestSessions,
    refreshActiveGuestSession,
  ]);

  const ensureGuestSession = useCallback(
    async (params: CreateGuestSessionRequest) => {
      const hotelKey = params.hotelSlug || params.hotelId || "";
      const existing = findGuestSessionAuth(hotelKey, params.tableNo ?? null);
      if (existing) {
        try {
          const check = await apiRegistry.guestSessions.getById(
            existing.sessionId,
            existing.apiKey
          );
          if (check.data && check.data.sessionStatus === "active") {
            setActiveGuestSession(check.data);
            connectGuestSession(existing);
            return { session: check.data, auth: existing };
          }
        } catch {
          if (!staffRef.current.isStaff) {
            clearGuestSessionAndCache();
          } else {
            clearGuestSessionAuth(existing.sessionId);
          }
        }
      }

      // Prevent duplicate active sessions on the same table or room from another device
      const normalizedTarget = normalizeTableCode(params.tableNo);
      if (normalizedTarget) {
        const conflict = guestSessions.find((s) => {
          if (s.sessionStatus !== "active") return false;
          if (params.hotelId && s.hotelId && s.hotelId !== params.hotelId) return false;
          if (params.hotelSlug && s.hotelSlug && s.hotelSlug !== params.hotelSlug) return false;
          return normalizeTableCode(s.tableNo) === normalizedTarget;
        });
        if (conflict) {
          throw new Error(
            `${params.tableNo} already has an active session on another device.`
          );
        }
      }

      const res = await apiRegistry.guestSessions.create(params, {
        withAuth: isStaff,
        withApiKey: true,
      });
      const session = res.data.session;
      const apiKey = res.data.apiKey;
      markSelfEcho("guest_session:created", session.sessionId);

      const auth = saveGuestSessionAuth({
        sessionId: session.sessionId,
        apiKey,
        hotelSlug: session.hotelSlug,
        hotelId: session.hotelId,
        tableNo: session.tableNo,
      });

      setActiveGuestSession(session);
      connectGuestSession(auth);
      if (isStaff) {
        upsertStaffSession(session);
      }
      return { session, auth };
    },
    [connectGuestSession, isStaff, markSelfEcho, upsertStaffSession]
  );

  const placeGuestOrder = useCallback(
    async (
      sessionId: string,
      payload: PlaceGuestOrderRequest,
      guestApiKey?: string
    ): Promise<GuestOrderActionResponse> => {
      markSelfEcho("guest_order:created", sessionId);
      try {
        const res = await apiRegistry.guestSessions.placeOrder(
          sessionId,
          payload,
          guestApiKey
        );
        if (res.data?.session) {
          if (staffRef.current.isStaff) upsertStaffSession(res.data.session);
          if (guestAuthRef.current?.sessionId === sessionId) {
            setActiveGuestSession(res.data.session);
          }
        }
        return res;
      } catch (err) {
        // For guest only: on 403 or any order API error, remove the session and clear guest cache
        if (!staffRef.current.isStaff) {
          clearGuestSessionAndCache();
        }
        throw err;
      }
    },
    [clearGuestSessionAndCache, markSelfEcho, setActiveGuestSession, upsertStaffSession]
  );

  const addGuestOrderItems = useCallback(
    async (
      sessionId: string,
      orderId: string,
      payload: AddGuestOrderItemsRequest
    ): Promise<GuestOrderActionResponse> => {
      markSelfEcho("guest_order:items_added", sessionId);
      const res = await apiRegistry.guestSessions.addOrderItems(
        sessionId,
        orderId,
        payload
      );
      if (res.data?.session) {
        if (staffRef.current.isStaff) upsertStaffSession(res.data.session);
        if (guestAuthRef.current?.sessionId === sessionId) {
          setActiveGuestSession(res.data.session);
        }
      }
      return res;
    },
    [markSelfEcho, upsertStaffSession]
  );

  const updateGuestOrderStatus = useCallback(
    async (
      sessionId: string,
      orderId: string,
      payload: UpdateGuestOrderStatusRequest
    ): Promise<GuestOrderActionResponse> => {
      markSelfEcho("guest_order:status_changed", sessionId);
      const res = await apiRegistry.guestSessions.updateOrderStatus(
        sessionId,
        orderId,
        payload
      );
      if (res.data?.session) {
        if (staffRef.current.isStaff) upsertStaffSession(res.data.session);
        if (guestAuthRef.current?.sessionId === sessionId) {
          setActiveGuestSession(res.data.session);
        }
      }
      return res;
    },
    [markSelfEcho, upsertStaffSession]
  );

  const updateGuestPaymentStatus = useCallback(
    async (
      sessionId: string,
      payload: UpdateGuestPaymentStatusRequest
    ): Promise<GuestSessionRecord> => {
      markSelfEcho("guest_payment:status_changed", sessionId);
      const res = await apiRegistry.guestSessions.updatePaymentStatus(
        sessionId,
        payload
      );
      if (res.data) {
        if (staffRef.current.isStaff) upsertStaffSession(res.data);
        if (guestAuthRef.current?.sessionId === sessionId) {
          setActiveGuestSession(res.data);
        }
      }
      return res.data;
    },
    [markSelfEcho, upsertStaffSession]
  );

  const updateGuestSession = useCallback(
    async (
      sessionId: string,
      payload: UpdateGuestSessionRequest
    ): Promise<GuestSessionRecord> => {
      markSelfEcho(
        payload.sessionStatus === "closed"
          ? "guest_session:closed"
          : "guest_session:updated",
        sessionId
      );
      const res = await apiRegistry.guestSessions.update(sessionId, payload);
      if (res.data) {
        if (staffRef.current.isStaff) upsertStaffSession(res.data);
        if (guestAuthRef.current?.sessionId === sessionId) {
          setActiveGuestSession(res.data);
        }
      }
      return res.data;
    },
    [markSelfEcho, upsertStaffSession]
  );

  const closeGuestSession = useCallback(
    async (sessionId: string) =>
      updateGuestSession(sessionId, { sessionStatus: "closed" }),
    [updateGuestSession]
  );

  const deleteGuestSession = useCallback(
    async (sessionId: string) => {
      markSelfEcho("guest_session:deleted", sessionId);
      await apiRegistry.guestSessions.remove(sessionId);
      removeStaffSession(sessionId);
      if (guestAuthRef.current?.sessionId === sessionId) {
        setActiveGuestSession(null);
        clearGuestSessionAuth(sessionId);
        setActiveGuestAuth(null);
      }
    },
    [markSelfEcho, removeStaffSession]
  );

  const callWaiter = useCallback(
    async (
      sessionId: string,
      payload?: { reason?: string; note?: string },
      guestApiKey?: string
    ): Promise<GuestSessionRecord> => {
      markSelfEcho("guest_waiter:called", sessionId);
      const effectiveGuestKey =
        guestApiKey ??
        (!staffRef.current.isStaff && guestAuthRef.current?.sessionId === sessionId
          ? guestAuthRef.current.apiKey
          : undefined);
      const res = await apiRegistry.guestSessions.callWaiter(
        sessionId,
        payload,
        effectiveGuestKey
      );
      if (res.data) {
        if (staffRef.current.isStaff) upsertStaffSession(res.data);
        if (guestAuthRef.current?.sessionId === sessionId) {
          setActiveGuestSession(res.data);
        }
      }
      return res.data;
    },
    [markSelfEcho, upsertStaffSession, setActiveGuestSession]
  );

  const acknowledgeWaiterCall = useCallback(
    async (sessionId: string): Promise<GuestSessionRecord> => {
      markSelfEcho("guest_waiter:acknowledged", sessionId);
      const res = await apiRegistry.guestSessions.acknowledgeWaiterCall(sessionId);
      if (res.data) {
        if (staffRef.current.isStaff) upsertStaffSession(res.data);
        if (guestAuthRef.current?.sessionId === sessionId) {
          setActiveGuestSession(res.data);
        }
      }
      return res.data;
    },
    [markSelfEcho, upsertStaffSession]
  );

  const liveTableStatusMap = useMemo<Record<string, TableOrderStatus>>(() => {
    const map: Record<string, TableOrderStatus> = {};
    for (const session of guestSessions) {
      if (session.sessionStatus !== "active") continue;
      const normalized = normalizeTableCode(session.tableNo);
      if (!normalized) continue;
      const status = deriveTableStatusFromSession(session);
      if (session.hotelId) {
        map[`${session.hotelId}:${normalized}`] = status;
      }
      map[normalized] = status;
    }
    return map;
  }, [guestSessions]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  return (
    <RealtimeContext.Provider
      value={{
        deviceId,
        wsStatus,
        guestSessions,
        guestSessionsLoading,
        liveTableStatusMap,
        activeGuestSession,
        activeGuestAuth,
        notifications,
        unreadCount,
        latestToast,
        dismissToast,
        markAllNotificationsRead,
        clearNotifications,
        refreshGuestSessions,
        connectGuestSession,
        ensureGuestSession,
        refreshActiveGuestSession,
        placeGuestOrder,
        addGuestOrderItems,
        updateGuestOrderStatus,
        updateGuestPaymentStatus,
        updateGuestSession,
        closeGuestSession,
        deleteGuestSession,
        callWaiter,
        acknowledgeWaiterCall,
        clearGuestSessionAndCache,
      }}
    >
      {children}
    </RealtimeContext.Provider>
  );
}

export function useRealtime() {
  const ctx = useContext(RealtimeContext);
  if (!ctx) {
    throw new Error("useRealtime must be used within a RealtimeProvider");
  }
  return ctx;
}
