import { API_CONFIG } from "../api/config";
import type {
  GuestOrderItemInput,
  GuestOrderRecord,
  GuestOrderStatus,
  GuestPaymentStatus,
  GuestSessionRecord,
} from "../api/registry";

export type WsClientMode = "staff" | "guest";

export type WsConnectionStatus =
  | "idle"
  | "connecting"
  | "connected"
  | "reconnecting"
  | "disconnected"
  | "error";

export type WsInboundEventType =
  | "ping"
  | "join"
  | "leave"
  | "guest_session:get"
  | "guest_order:place"
  | "guest_order:add_items"
  | "guest_order:update_status"
  | "guest_payment:update_status"
  | "guest_session:close"
  | "guest_session:call_waiter"
  | "guest_session:acknowledge_waiter_call"
  | "guest_bill:get"
  | "guest_bill:apply_adjustments"
  | "guest_bill:remove_adjustment";

export type WsOutboundEventType =
  | "connected"
  | "pong"
  | "joined"
  | "left"
  | "guest_session:created"
  | "guest_session:updated"
  | "guest_session:closed"
  | "guest_session:deleted"
  | "guest_session:expired"
  | "guest_session:unpaid_reminder"
  | "guest_session:connected"
  | "guest_session:disconnected"
  | "guest_order:created"
  | "guest_order:items_added"
  | "guest_order:status_changed"
  | "guest_payment:status_changed"
  | "guest_payment:paid"
  | "guest_bill:updated"
  | "guest_waiter:called"
  | "guest_waiter:acknowledged"
  | "error";

export interface WsEnvelope<T = unknown> {
  event: WsOutboundEventType | string;
  data?: T;
  payload?: T;
  message?: string;
  error?: string | { message?: string; code?: string };
  timestamp?: string;
  room?: string;
  sessionId?: string;
  hotelSlug?: string;
  order?: GuestOrderRecord;
  session?: GuestSessionRecord;
  [key: string]: unknown;
}

export type WsEventHandler<T = unknown> = (envelope: WsEnvelope<T>) => void;
export type WsStatusHandler = (status: WsConnectionStatus) => void;

export interface WsPlaceOrderPayload {
  sessionId: string;
  items: GuestOrderItemInput[];
  notes?: string;
}

export interface WsAddOrderItemsPayload {
  sessionId: string;
  orderId: string;
  items: GuestOrderItemInput[];
}

export interface WsUpdateOrderStatusPayload {
  sessionId: string;
  orderId: string;
  status: GuestOrderStatus;
  rejectionReason?: string;
}

export interface WsUpdatePaymentStatusPayload {
  sessionId: string;
  paymentStatus: GuestPaymentStatus;
  paymentNote?: string;
}

export interface WsCloseSessionPayload {
  sessionId: string;
}

export type WsConnectConfig =
  | {
      mode: "staff";
      token: string;
    }
  | {
      mode: "guest";
      sessionId: string;
      apiKey: string;
    };

function buildWsUrl(config: WsConnectConfig): string {
  const url = new URL(API_CONFIG.wsUrl);
  if (config.mode === "staff") {
    url.searchParams.set("token", config.token);
  } else {
    url.searchParams.set("sessionId", config.sessionId);
    url.searchParams.set("apiKey", config.apiKey);
  }
  return url.toString();
}

export function extractWsSession(envelope: WsEnvelope): GuestSessionRecord | null {
  const data = (envelope.data ?? envelope.payload) as Record<string, unknown> | undefined;
  if (data && typeof data === "object") {
    if ("session" in data && data.session && typeof data.session === "object") {
      return data.session as GuestSessionRecord;
    }
    if ("sessionId" in data && "orders" in data && "hotelSlug" in data) {
      return data as unknown as GuestSessionRecord;
    }
  }
  if (envelope.session && typeof envelope.session === "object") {
    return envelope.session;
  }
  return null;
}

export function extractWsOrder(envelope: WsEnvelope): GuestOrderRecord | null {
  const data = (envelope.data ?? envelope.payload) as Record<string, unknown> | undefined;
  if (data && typeof data === "object") {
    if ("order" in data && data.order && typeof data.order === "object") {
      return data.order as GuestOrderRecord;
    }
    if ("orderId" in data && "orderNo" in data) {
      return data as unknown as GuestOrderRecord;
    }
  }
  if (envelope.order && typeof envelope.order === "object") {
    return envelope.order;
  }
  return null;
}

export function extractWsSessionId(envelope: WsEnvelope): string | null {
  const session = extractWsSession(envelope);
  if (session?.sessionId) return session.sessionId;
  if (typeof envelope.sessionId === "string" && envelope.sessionId) {
    return envelope.sessionId;
  }
  const data = (envelope.data ?? envelope.payload) as Record<string, unknown> | undefined;
  if (data && typeof data.sessionId === "string" && data.sessionId) {
    return data.sessionId;
  }
  return null;
}

export function extractWsHotelSlug(envelope: WsEnvelope): string | null {
  const session = extractWsSession(envelope);
  if (session?.hotelSlug) return session.hotelSlug;
  if (typeof envelope.hotelSlug === "string" && envelope.hotelSlug) {
    return envelope.hotelSlug;
  }
  const data = (envelope.data ?? envelope.payload) as Record<string, unknown> | undefined;
  if (data && typeof data.hotelSlug === "string" && data.hotelSlug) {
    return data.hotelSlug;
  }
  return null;
}

export class SocialDineWsClient {
  private socket: WebSocket | null = null;
  private config: WsConnectConfig | null = null;
  private status: WsConnectionStatus = "idle";
  private shouldReconnect = false;
  private reconnectAttempts = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private listeners = new Map<string, Set<WsEventHandler>>();
  private anyListeners = new Set<WsEventHandler>();
  private statusListeners = new Set<WsStatusHandler>();

  getConnectionStatus(): WsConnectionStatus {
    return this.status;
  }

  getMode(): WsClientMode | null {
    return this.config?.mode ?? null;
  }

  private setStatus(next: WsConnectionStatus) {
    if (this.status === next) return;
    this.status = next;
    for (const handler of this.statusListeners) {
      handler(next);
    }
  }

  onStatusChange(handler: WsStatusHandler): () => void {
    this.statusListeners.add(handler);
    handler(this.status);
    return () => {
      this.statusListeners.delete(handler);
    };
  }

  on<T = unknown>(
    event: WsOutboundEventType | string,
    handler: WsEventHandler<T>
  ): () => void {
    const set = this.listeners.get(event) ?? new Set<WsEventHandler>();
    set.add(handler as WsEventHandler);
    this.listeners.set(event, set);
    return () => {
      set.delete(handler as WsEventHandler);
      if (set.size === 0) {
        this.listeners.delete(event);
      }
    };
  }

  onAny(handler: WsEventHandler): () => void {
    this.anyListeners.add(handler);
    return () => {
      this.anyListeners.delete(handler);
    };
  }

  connectStaff(token: string) {
    this.connect({ mode: "staff", token });
  }

  connectGuest(sessionId: string, apiKey: string) {
    this.connect({ mode: "guest", sessionId, apiKey });
  }

  connect(config: WsConnectConfig) {
    this.config = config;
    this.shouldReconnect = true;
    this.reconnectAttempts = 0;
    this.clearTimers();
    this.closeSocketOnly();
    this.openSocket(false);
  }

  disconnect() {
    this.shouldReconnect = false;
    this.config = null;
    this.clearTimers();
    this.closeSocketOnly();
    this.setStatus("disconnected");
  }

  private clearTimers() {
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.heartbeatTimer !== null) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  private closeSocketOnly() {
    if (this.socket) {
      const ws = this.socket;
      this.socket = null;
      ws.onopen = null;
      ws.onmessage = null;
      ws.onerror = null;
      ws.onclose = null;
      if (
        ws.readyState === WebSocket.OPEN ||
        ws.readyState === WebSocket.CONNECTING
      ) {
        ws.close(1000, "Client closed");
      }
    }
  }

  private openSocket(isReconnect: boolean) {
    if (!this.config) return;
    if (typeof WebSocket === "undefined") {
      this.setStatus("error");
      return;
    }

    this.setStatus(isReconnect ? "reconnecting" : "connecting");

    let ws: WebSocket;
    try {
      ws = new WebSocket(buildWsUrl(this.config));
    } catch {
      this.setStatus("error");
      this.scheduleReconnect();
      return;
    }

    this.socket = ws;

    ws.onopen = () => {
      this.reconnectAttempts = 0;
      this.setStatus("connected");
      this.startHeartbeat();
    };

    ws.onmessage = (evt) => {
      if (typeof evt.data !== "string") return;
      let parsed: WsEnvelope;
      try {
        const raw = JSON.parse(evt.data) as Record<string, unknown>;
        const eventName =
          typeof raw.event === "string"
            ? raw.event
            : typeof raw.type === "string"
              ? raw.type
              : "message";
        parsed = { ...raw, event: eventName };
      } catch {
        return;
      }

      const eventHandlers = this.listeners.get(parsed.event);
      if (eventHandlers) {
        for (const handler of eventHandlers) {
          handler(parsed);
        }
      }
      for (const handler of this.anyListeners) {
        handler(parsed);
      }
    };

    ws.onerror = () => {
      this.setStatus("error");
    };

    ws.onclose = () => {
      if (this.heartbeatTimer !== null) {
        clearInterval(this.heartbeatTimer);
        this.heartbeatTimer = null;
      }
      if (this.socket === ws) {
        this.socket = null;
      }
      if (this.shouldReconnect && this.config) {
        this.setStatus("reconnecting");
        this.scheduleReconnect();
      } else {
        this.setStatus("disconnected");
      }
    };
  }

  private startHeartbeat() {
    if (this.heartbeatTimer !== null) {
      clearInterval(this.heartbeatTimer);
    }
    this.heartbeatTimer = setInterval(() => {
      if (this.socket?.readyState === WebSocket.OPEN) {
        this.ping();
      }
    }, 25000);
  }

  private scheduleReconnect() {
    if (!this.shouldReconnect || !this.config) return;
    if (this.reconnectTimer !== null) return;
    const delay = Math.min(15000, 1000 * Math.pow(1.7, this.reconnectAttempts));
    this.reconnectAttempts += 1;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.openSocket(true);
    }, delay);
  }

  send<T = Record<string, unknown>>(
    event: WsInboundEventType,
    data?: T
  ): boolean {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
      return false;
    }
    try {
      const payload =
        data && typeof data === "object"
          ? { event, data, ...data }
          : { event };
      this.socket.send(JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  ping(): boolean {
    return this.send("ping");
  }

  join(room: string): boolean {
    return this.send("join", { room });
  }

  leave(room: string): boolean {
    return this.send("leave", { room });
  }

  getSession(sessionId: string): boolean {
    return this.send("guest_session:get", { sessionId });
  }

  placeOrder(payload: WsPlaceOrderPayload): boolean {
    return this.send("guest_order:place", payload);
  }

  addOrderItems(payload: WsAddOrderItemsPayload): boolean {
    return this.send("guest_order:add_items", payload);
  }

  updateOrderStatus(payload: WsUpdateOrderStatusPayload): boolean {
    return this.send("guest_order:update_status", payload);
  }

  updatePaymentStatus(payload: WsUpdatePaymentStatusPayload): boolean {
    return this.send("guest_payment:update_status", payload);
  }

  callWaiter(payload: { sessionId: string; reason?: string; note?: string }): boolean {
    return this.send("guest_session:call_waiter", payload);
  }

  acknowledgeWaiterCall(sessionId: string): boolean {
    return this.send("guest_session:acknowledge_waiter_call", { sessionId });
  }

  closeSession(payload: WsCloseSessionPayload): boolean {
    return this.send("guest_session:close", payload);
  }
}

export const wsClient = new SocialDineWsClient();
