import { apiClient } from "./client";

/* -------------------------------------------------------------------------- */
/* OpenAPI Response & Request Types (http://localhost:4001/docs/json)         */
/* -------------------------------------------------------------------------- */

export interface HealthStatusResponse {
  status: "healthy" | "unhealthy";
}

export interface HealthDbResponse {
  status: "healthy" | "unhealthy";
  timestamp: string;
  database: {
    name: string;
    engine: string;
    status: string;
    latencyMs: number;
    database: string;
    error?: string;
  };
}

export interface HealthAllResponse {
  status: "healthy" | "unhealthy";
  service: string;
  environment: "development" | "test" | "production";
  uptimeSeconds: number;
  timestamp: string;
  databases: Record<string, unknown>;
}

export interface SignupRequest {
  name: string;
  email: string;
  password: string;
}

export interface SignupResponse {
  success: true;
  message: string;
  data: {
    id: string;
    name: string;
    email: string;
    role: string;
    hotelSlug: string;
    createdAt: string;
  };
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginHotelSummary {
  id: string;
  name: string;
  slug: string;
}

export interface LoginResponse {
  success: true;
  data: {
    token: string;
    tokenType: string;
    expiresInSeconds: number;
    expiresAt: string;
    jti: string;
    hotelSlug: string | null;
    hotel?: LoginHotelSummary | null;
    hotels?: LoginHotelSummary[];
    role: string;
    user: {
      id?: string;
      name?: string;
      email?: string;
      role?: string;
      hotelSlug?: string | null;
      [key: string]: unknown;
    };
  };
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ForgotPasswordResponse {
  success: true;
  message: string;
  expiresInSeconds: number;
  devOtp?: string;
}

export interface VerifyOtpRequest {
  email: string;
  otp: string;
  purpose?: "password-reset" | "verify-email";
}

export interface VerifyOtpResponse {
  success: true;
  message: string;
  resetToken: string;
  expiresInSeconds: number;
}

export interface ResetPasswordRequest {
  resetToken?: string;
  email?: string;
  currentPassword?: string;
  newPassword: string;
}

export interface MessageResponse {
  success: true;
  message: string;
}

export interface SessionListResponse {
  success: true;
  data: Array<Record<string, unknown>>;
}

export interface WaitlistRequest {
  name: string;
  email: string;
  phone: string;
}

export interface FeedbackRequest {
  name: string;
  email: string;
  rating: number;
  feedback: string;
}

export interface NewsletterRequest {
  email: string;
}

export type HotelServiceType = "tables" | "rooms" | "both";

export interface ApiHotel {
  id: string;
  name: string;
  slug: string;
  ownerId: string;
  managerName: string;
  city: string;
  pinCode: string;
  fullAddress: string;
  serviceType: HotelServiceType;
  totalTables: number;
  totalRooms: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateHotelRequest {
  name: string;
  city: string;
  pinCode: string;
  fullAddress: string;
  serviceType?: HotelServiceType;
  totalTables?: number;
  totalRooms?: number;
  manager: {
    name: string;
    email: string;
    password: string;
  };
}

export interface UpdateHotelRequest {
  name?: string;
  city?: string;
  pinCode?: string;
  fullAddress?: string;
  serviceType?: HotelServiceType;
  totalTables?: number;
  totalRooms?: number;
}

export interface HotelListResponse {
  success: true;
  data: ApiHotel[];
}

export interface HotelItemResponse {
  success: true;
  data: ApiHotel;
  message?: string;
}

export interface CreateHotelResponse {
  success: true;
  message: string;
  data: {
    hotel: ApiHotel;
    manager: Record<string, unknown>;
  };
}

export interface ApiProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  phone: string | null;
  secondaryPhone: string | null;
  personalAddress: string | null;
  headquarterAddress?: string | null;
  updatedAt: string;
}

export interface UpdateProfileRequest {
  name?: string;
  phone?: string | null;
  secondaryPhone?: string | null;
  personalAddress?: string | null;
  headquarterAddress?: string | null;
}

export interface ProfileResponse {
  success: true;
  data: ApiProfile;
  message?: string;
}

export type StaffRole = "manager" | "receptionist" | "billing" | "waiter" | "chef";

export interface ApiStaffMember {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: StaffRole;
  hotelId: string;
  hotelSlug: string;
  isActive: boolean;
  createdAt: string;
}

export interface CreateStaffRequest {
  hotelId: string;
  name: string;
  email: string;
  password: string;
  role: StaffRole;
  phone?: string;
}

export interface UpdateStaffRoleRequest {
  hotelId: string;
  role: StaffRole;
}

export interface StaffListResponse {
  success: true;
  data: ApiStaffMember[];
}

export interface StaffItemResponse {
  success: true;
  message: string;
  data: ApiStaffMember;
}

export type ApiAttendanceStatus =
  | "present"
  | "absent"
  | "half_day"
  | "leave"
  | "late";

export interface MarkAttendanceRequest {
  hotelId: string;
  userId: string;
  date: string;
  status: ApiAttendanceStatus;
  checkIn?: string | null;
  checkOut?: string | null;
}

export interface ApiAttendanceItem {
  hotelId: string;
  userId: string;
  name: string;
  role: string;
  date: string;
  status: ApiAttendanceStatus;
  statusCode?: string;
  checkIn: string | null;
  checkOut: string | null;
}

export interface AttendanceListResponse {
  success: true;
  data: {
    items: ApiAttendanceItem[];
    summary: Record<string, unknown>;
  };
}

export interface MarkAttendanceResponse {
  success: true;
  message: string;
  data: ApiAttendanceItem;
}

export interface ApiCategory {
  id: string;
  hotelId: string;
  hotelSlug: string;
  name: string;
  slug: string;
  itemCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryListResponse {
  success: true;
  data: ApiCategory[];
}

export interface CategoryItemResponse {
  success: true;
  message: string;
  data: ApiCategory;
}

export interface ApiMenuItem {
  id: string;
  hotelId: string;
  hotelSlug: string;
  dishName: string;
  categoryId: string;
  categoryName?: string;
  price: number;
  prepMin: number;
  imageUrls: string[];
  customizations: string[];
  isAvailable: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateMenuItemRequest {
  hotelId: string;
  dishName: string;
  categoryId: string;
  price: number;
  prepMin: number;
  imageUrls: string[];
  customizations?: string[];
  isAvailable?: boolean;
}

export interface UpdateMenuItemRequest {
  hotelId: string;
  dishName?: string;
  categoryId?: string;
  price?: number;
  prepMin?: number;
  imageUrls?: string[];
  customizations?: string[];
  isAvailable?: boolean;
}

export interface MenuItemListResponse {
  success: true;
  data: {
    items: ApiMenuItem[];
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface MenuItemResponse {
  success: true;
  message?: string;
  data: ApiMenuItem;
}

/* -------------------------------------------------------------------------- */
/* Guest Sessions (Firebase RTDB + Per-Session API Key + WebSocket /ws)       */
/* -------------------------------------------------------------------------- */

export type GuestOrderStatus =
  | "ordered"
  | "items_added"
  | "preparing"
  | "ready"
  | "served"
  | "completed"
  | "rejected"
  | "cancelled";

export type GuestSessionOrderStatus = "pending" | GuestOrderStatus;

export type GuestPaymentStatus = "unpaid" | "partial" | "paid" | "refunded";

export type GuestSessionStatus = "active" | "closed";

export interface GuestOrderActor {
  type: "guest" | "staff";
  id: string;
  role: string;
}

export interface GuestOrderItemRecord {
  itemId: string;
  dishName: string;
  quantity: number;
  unitPrice: number;
  customizations: Record<string, boolean>;
  notes: string | null;
  lineTotal: number;
  isAddedLater?: boolean;
  addedAt?: string | null;
}

export interface GuestOrderRecord {
  orderId: string;
  orderNo: string;
  orderTime: string;
  status: GuestOrderStatus;
  items: GuestOrderItemRecord[];
  subtotal: number;
  notes: string | null;
  rejectionReason: string | null;
  hasAdditionalItems?: boolean;
  additionalItemsCount?: number;
  lastItemAddedAt?: string | null;
  createdBy: GuestOrderActor;
  updatedBy: GuestOrderActor;
  createdAt: string;
  updatedAt: string;
}

export interface GuestWaiterCallRecord {
  status: "none" | "pending" | "acknowledged";
  callId: string | null;
  reason: string | null;
  note: string | null;
  requestedAt: string | null;
  acknowledgedAt: string | null;
  acknowledgedBy: { id: string; role: string } | null;
}

export interface GuestSessionRecord {
  sessionId: string;
  hotelId: string;
  hotelSlug: string;
  tableNo: string | null;
  guestName: string | null;
  guestPhone: string | null;
  notes: string | null;
  loginTime: string;
  orderTime: string | null;
  orderNo: string | null;
  orderStatus: GuestSessionOrderStatus;
  paymentStatus: GuestPaymentStatus;
  paymentNote: string | null;
  paidAt?: string | null;
  sessionStatus: GuestSessionStatus;
  totalAmount: number;
  waiterCall?: GuestWaiterCallRecord;
  orders: GuestOrderRecord[];
  createdAt: string;
  updatedAt: string;
  closedAt: string | null;
}

export interface GuestSessionWsInfo {
  path: string;
  guestQuery: string;
  room: string;
}

export interface CreateGuestSessionRequest {
  hotelId?: string;
  hotelSlug?: string;
  tableNo?: string;
  guestName?: string;
  guestPhone?: string;
  notes?: string;
}

export interface CreateGuestSessionResponse {
  success: true;
  message: string;
  data: {
    session: GuestSessionRecord;
    apiKey: string;
    websocket: GuestSessionWsInfo;
  };
}

export interface ListGuestSessionsQuery {
  hotelId?: string;
  hotelSlug?: string;
  sessionStatus?: GuestSessionStatus;
  orderStatus?: GuestSessionOrderStatus;
  paymentStatus?: GuestPaymentStatus;
  tableNo?: string;
  limit?: number;
}

export interface ListGuestSessionsResponse {
  success: true;
  data: {
    sessions: GuestSessionRecord[];
    total: number;
  };
}

export interface GuestSessionResponse {
  success: true;
  message?: string;
  data: GuestSessionRecord;
}

export interface UpdateGuestSessionRequest {
  tableNo?: string | null;
  guestName?: string | null;
  guestPhone?: string | null;
  notes?: string | null;
  sessionStatus?: GuestSessionStatus;
  orderStatus?: GuestSessionOrderStatus;
  paymentStatus?: GuestPaymentStatus;
}

export interface DeleteGuestSessionResponse {
  success: true;
  message: string;
  data: {
    sessionId: string;
    hotelSlug: string;
  };
}

export interface GuestOrderItemInput {
  menuItemId: string;
  quantity: number;
  customizations?: Record<string, boolean>;
  notes?: string;
}

export interface PlaceGuestOrderRequest {
  items: GuestOrderItemInput[];
  notes?: string;
}

export interface AddGuestOrderItemsRequest {
  items: GuestOrderItemInput[];
}

export interface GuestOrderActionResponse {
  success: true;
  message: string;
  data: {
    order: GuestOrderRecord;
    session: GuestSessionRecord;
  };
}

export interface UpdateGuestOrderStatusRequest {
  status: GuestOrderStatus;
  rejectionReason?: string;
}

export interface UpdateGuestPaymentStatusRequest {
  paymentStatus: GuestPaymentStatus;
  paymentNote?: string;
}

export type GuestBillAdjustmentKind = "charge" | "discount";
export type GuestBillAdjustmentValueType = "fixed" | "percentage";

export interface GuestBillAdjustmentInput {
  kind: GuestBillAdjustmentKind;
  label: string;
  valueType: GuestBillAdjustmentValueType;
  value: number;
}

export interface GuestBillAdjustmentRecord {
  adjustmentId: string;
  kind: GuestBillAdjustmentKind;
  label: string;
  valueType: GuestBillAdjustmentValueType;
  value: number;
  computedAmount: number;
  appliedBy?: { id: string; role: string } | null;
  appliedAt?: string;
}

export interface GuestBillSummary {
  subtotal: number;
  customChargesTotal: number;
  discountTotal: number;
  taxableAmount: number;
  hasGst: boolean;
  gstNo?: string | null;
  gstRatePercent: number;
  gstAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  grandTotal: number;
}

export interface ApplyBillAdjustmentsRequest {
  sessionIds: string[];
  adjustments: GuestBillAdjustmentInput[];
  gstRatePercent?: number;
}

export interface ApplyBillAdjustmentsResponse {
  success: true;
  message: string;
  data: {
    appliedCount: number;
    sessions: GuestSessionRecord[];
  };
}

export interface GuestSessionBillData {
  sessionId: string;
  hotelId: string;
  hotelSlug: string;
  tableNo: string | null;
  guestName: string | null;
  guestPhone: string | null;
  loginTime: string;
  orderTime: string | null;
  orderNo: string | null;
  orderStatus: GuestSessionOrderStatus;
  paymentStatus: GuestPaymentStatus;
  paymentNote: string | null;
  paidAt: string | null;
  sessionStatus: GuestSessionStatus;
  itemsCount: number;
  items: GuestOrderItemRecord[];
  excludedOrders?: GuestOrderRecord[];
  orders: GuestOrderRecord[];
  adjustments: GuestBillAdjustmentRecord[];
  summary: GuestBillSummary;
  generatedAt: string;
}

export interface GuestSessionBillResponse {
  success: true;
  message?: string;
  data: GuestSessionBillData;
}

export interface HistorySessionRecord {
  sessionId: string;
  hotelId: string;
  hotelSlug: string;
  tableNo: string | null;
  guestName: string | null;
  guestPhone: string | null;
  notes: string | null;
  loginTime: string | null;
  orderTime: string | null;
  orderNo: string | null;
  orderStatus: GuestSessionOrderStatus;
  paymentStatus: GuestPaymentStatus;
  paymentNote: string | null;
  sessionStatus: GuestSessionStatus;
  totalAmount: number;
  ordersCount: number;
  orders: GuestOrderRecord[];
  adjustments?: GuestBillAdjustmentRecord[];
  bill?: GuestBillSummary | null;
  paidAt: string | null;
  archivedAt: string | null;
}

export interface HistoryOrderRecord {
  orderId: string;
  sessionId: string;
  hotelId: string;
  hotelSlug: string;
  orderNo: string;
  orderTime: string;
  status: GuestOrderStatus;
  subtotal: number;
  notes: string | null;
  rejectionReason: string | null;
  itemsCount: number;
  items: GuestOrderItemRecord[];
  hasAdditionalItems?: boolean;
  paymentStatus: GuestPaymentStatus;
  paymentNote: string | null;
  paidAt: string | null;
  archivedAt: string | null;
}

export interface HistoryOrderDetail extends HistoryOrderRecord {
  tableNo: string | null;
  guestName: string | null;
  guestPhone: string | null;
  loginTime: string | null;
  sessionNotes: string | null;
  sessionTotalAmount: number;
  adjustments: GuestBillAdjustmentRecord[];
  summary: GuestBillSummary;
}

export interface ListHistoryQuery {
  hotelId?: string;
  hotelSlug?: string;
  tableNo?: string;
  sessionId?: string;
  orderNo?: string;
  status?: GuestOrderStatus;
  paymentStatus?: GuestPaymentStatus;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export interface ListHistorySessionsResponse {
  success: true;
  data: {
    items: HistorySessionRecord[];
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ListHistoryOrdersResponse {
  success: true;
  data: {
    items: HistoryOrderRecord[];
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface HistoryOrderDetailResponse {
  success: true;
  data: HistoryOrderDetail;
}

export type HotelDiscountMode = "none" | "menu" | "all_bills" | "both";

export interface HotelSettingsConfig {
  discountMode: HotelDiscountMode;
  globalDiscountEnabled: boolean;
  globalDiscountLabel: string;
  globalDiscountType: "fixed" | "percentage";
  globalDiscountValue: number;
  globalChargeEnabled: boolean;
  globalChargeLabel: string;
  globalChargeType: "fixed" | "percentage";
  globalChargeValue: number;
  defaultGstRatePercent: number;
}

export interface HotelSettingsData {
  hotelId: string;
  hotelSlug: string;
  gstNo: string | null;
  settings: HotelSettingsConfig;
}

export interface HotelSettingsResponse {
  success: true;
  message?: string;
  data: HotelSettingsData;
}

export interface UpdateHotelSettingsRequest {
  gstNo?: string | null;
  discountMode?: HotelDiscountMode;
  globalDiscountEnabled?: boolean;
  globalDiscountLabel?: string;
  globalDiscountType?: "fixed" | "percentage";
  globalDiscountValue?: number;
  globalChargeEnabled?: boolean;
  globalChargeLabel?: string;
  globalChargeType?: "fixed" | "percentage";
  globalChargeValue?: number;
  defaultGstRatePercent?: number;
}

/* -------------------------------------------------------------------------- */
/* Single Centralized API Function Registry                                   */
/* -------------------------------------------------------------------------- */

export const apiRegistry = {
  system: {
    health: () =>
      apiClient.get<HealthStatusResponse>("/health/", { withAuth: false }),
    healthGeneralDb: () =>
      apiClient.get<HealthDbResponse>("/health/generaldb", { withAuth: false }),
    healthPostgres: () =>
      apiClient.get<HealthDbResponse>("/health/postgres", { withAuth: false }),
    healthValkey: () =>
      apiClient.get<HealthDbResponse>("/health/valkey", { withAuth: false }),
    healthAll: () =>
      apiClient.get<HealthAllResponse>("/health/all", { withAuth: false }),
    openApiSpec: () =>
      apiClient.get<Record<string, unknown>>("/docs/json", {
        withApiKey: false,
        withAuth: false,
      }),
  },

  auth: {
    signup: (payload: SignupRequest) =>
      apiClient.post<SignupResponse>("/api/v1/auth/signup", payload, {
        withAuth: false,
      }),
    login: (payload: LoginRequest) =>
      apiClient.post<LoginResponse>("/api/v1/auth/login", payload, {
        withAuth: false,
      }),
    forgotPassword: (payload: ForgotPasswordRequest) =>
      apiClient.post<ForgotPasswordResponse>(
        "/api/v1/auth/forgot-password",
        payload,
        { withAuth: false }
      ),
    sendVerificationOtp: (payload: ForgotPasswordRequest) =>
      apiClient.post<ForgotPasswordResponse>(
        "/api/v1/auth/send-verification-otp",
        payload,
        { withAuth: false }
      ),
    verifyOtp: (payload: VerifyOtpRequest) =>
      apiClient.post<VerifyOtpResponse>("/api/v1/auth/verify-otp", payload, {
        withAuth: false,
      }),
    resetPassword: (payload: ResetPasswordRequest) =>
      apiClient.post<MessageResponse>("/api/v1/auth/reset-password", payload, {
        withAuth: false,
      }),
    sessions: () =>
      apiClient.get<SessionListResponse>("/api/v1/auth/sessions"),
    logout: () => apiClient.post<MessageResponse>("/api/v1/auth/logout"),
    revokeSession: (jti: string) =>
      apiClient.post<MessageResponse>(`/api/v1/auth/sessions/${jti}/revoke`),
    revokeAllSessions: () =>
      apiClient.post<MessageResponse>("/api/v1/auth/sessions/revoke-all"),
  },

  profile: {
    get: () =>
      apiClient.get<ProfileResponse>("/api/v1/profile/", {
        withApiKey: false,
      }),
    update: (payload: UpdateProfileRequest) =>
      apiClient.patch<ProfileResponse>("/api/v1/profile/", payload, {
        withApiKey: false,
      }),
  },

  general: {
    joinWaitlist: (payload: WaitlistRequest) =>
      apiClient.post<{ success: true; message: string; data: Record<string, unknown> }>(
        "/api/v1/general/waitlist/",
        payload,
        { withAuth: false }
      ),
    submitFeedback: (payload: FeedbackRequest) =>
      apiClient.post<{ success: true; message: string; data: Record<string, unknown> }>(
        "/api/v1/general/feedback/",
        payload,
        { withAuth: false }
      ),
    subscribeNewsletter: (payload: NewsletterRequest) =>
      apiClient.post<{ success: true; message: string; data: Record<string, unknown> }>(
        "/api/v1/general/news-subscribers/",
        payload,
        { withAuth: false }
      ),
    unsubscribeNewsletter: (payload: NewsletterRequest) =>
      apiClient.post<{ success: true; message: string; data: Record<string, unknown> }>(
        "/api/v1/general/news-subscribers/unsubscribe",
        payload,
        { withAuth: false }
      ),
  },

  hotels: {
    list: () =>
      apiClient.get<HotelListResponse>("/api/v1/hotels/", {
        withApiKey: false,
      }),
    getById: (hotelId: string) =>
      apiClient.get<HotelItemResponse>(`/api/v1/hotels/${hotelId}`, {
        withApiKey: false,
      }),
    create: (payload: CreateHotelRequest) =>
      apiClient.post<CreateHotelResponse>("/api/v1/hotels/", payload, {
        withApiKey: false,
      }),
    update: (hotelId: string, payload: UpdateHotelRequest) =>
      apiClient.patch<HotelItemResponse>(`/api/v1/hotels/${hotelId}`, payload, {
        withApiKey: false,
      }),
    getSettings: (hotelId: string) =>
      apiClient.get<HotelSettingsResponse>(
        `/api/v1/hotels/${encodeURIComponent(hotelId)}/settings`,
        { withApiKey: false }
      ),
    updateSettings: (hotelId: string, payload: UpdateHotelSettingsRequest) =>
      apiClient.patch<HotelSettingsResponse>(
        `/api/v1/hotels/${encodeURIComponent(hotelId)}/settings`,
        payload,
        { withApiKey: false }
      ),
    remove: (hotelId: string) =>
      apiClient.delete<MessageResponse>(`/api/v1/hotels/${hotelId}`, {
        withApiKey: false,
      }),
  },

  categories: {
    list: (query: { hotelId?: string; hotelSlug?: string; search?: string }) =>
      apiClient.get<CategoryListResponse>("/api/v1/menu/categories", {
        query,
        withApiKey: false,
      }),
    listPublic: (query: { hotelId?: string; hotelSlug?: string; search?: string }) =>
      apiClient.get<CategoryListResponse>("/api/v1/menu/categories", {
        query,
        withApiKey: true,
        withAuth: false,
      }),
    create: (payload: { hotelId: string; name: string }) =>
      apiClient.post<CategoryItemResponse>("/api/v1/menu/categories", payload, {
        withApiKey: false,
      }),
    update: (categoryId: string, payload: { hotelId: string; name: string }) =>
      apiClient.patch<CategoryItemResponse>(
        `/api/v1/menu/categories/${categoryId}`,
        payload,
        { withApiKey: false }
      ),
    remove: (categoryId: string, hotelId: string) =>
      apiClient.delete<MessageResponse>(
        `/api/v1/menu/categories/${categoryId}`,
        { query: { hotelId }, withApiKey: false }
      ),
  },

  menu: {
    list: (query: {
      hotelId?: string;
      hotelSlug?: string;
      categoryId?: string;
      search?: string;
      isAvailable?: "true" | "false";
      page?: number;
      limit?: number;
    }) =>
      apiClient.get<MenuItemListResponse>("/api/v1/menu/items", {
        query,
        withApiKey: false,
      }),
    listPublic: (query: {
      hotelId?: string;
      hotelSlug?: string;
      categoryId?: string;
      search?: string;
      isAvailable?: "true" | "false";
      page?: number;
      limit?: number;
    }) =>
      apiClient.get<MenuItemListResponse>("/api/v1/menu/items", {
        query,
        withApiKey: true,
        withAuth: false,
      }),
    getById: (itemId: string, query: { hotelId?: string; hotelSlug?: string } | string) =>
      apiClient.get<MenuItemResponse>(`/api/v1/menu/items/${itemId}`, {
        query: typeof query === "string" ? { hotelId: query } : query,
        withApiKey: false,
      }),
    create: (payload: CreateMenuItemRequest) =>
      apiClient.post<MenuItemResponse>("/api/v1/menu/items", payload, {
        withApiKey: false,
      }),
    update: (itemId: string, payload: UpdateMenuItemRequest) =>
      apiClient.patch<MenuItemResponse>(
        `/api/v1/menu/items/${itemId}`,
        payload,
        { withApiKey: false }
      ),
    remove: (itemId: string, hotelId: string) =>
      apiClient.delete<MessageResponse>(`/api/v1/menu/items/${itemId}`, {
        query: { hotelId },
        withApiKey: false,
      }),
  },

  staff: {
    list: (query: { hotelId: string; role?: StaffRole; isActive?: "true" | "false" }) =>
      apiClient.get<StaffListResponse>("/api/v1/staff/", {
        query,
        withApiKey: false,
      }),
    create: (payload: CreateStaffRequest) =>
      apiClient.post<StaffItemResponse>("/api/v1/staff/", payload, {
        withApiKey: false,
      }),
    updateRole: (staffId: string, payload: UpdateStaffRoleRequest) =>
      apiClient.patch<StaffItemResponse>(
        `/api/v1/staff/${staffId}/role`,
        payload,
        { withApiKey: false }
      ),
    remove: (staffId: string, hotelId: string) =>
      apiClient.delete<MessageResponse>(`/api/v1/staff/${staffId}`, {
        query: { hotelId },
        withApiKey: false,
      }),
  },

  attendance: {
    list: (query: {
      hotelId: string;
      from: string;
      to: string;
      userId?: string;
    }) =>
      apiClient.get<AttendanceListResponse>("/api/v1/staff/attendance", {
        query,
        withApiKey: false,
      }),
    mark: (payload: MarkAttendanceRequest) =>
      apiClient.post<MarkAttendanceResponse>(
        "/api/v1/staff/attendance",
        payload,
        { withApiKey: false }
      ),
  },

  guestSessions: {
    /** Create guest session & issue per-session API key (JWT or x-api-key) */
    create: (payload: CreateGuestSessionRequest, options?: { withAuth?: boolean; withApiKey?: boolean }) =>
      apiClient.post<CreateGuestSessionResponse>(
        "/api/v1/guest-sessions/",
        payload,
        {
          withAuth: options?.withAuth ?? true,
          withApiKey: options?.withApiKey ?? true,
        }
      ),
    /** List guest sessions for a hotel (Staff JWT) */
    list: (query?: ListGuestSessionsQuery) =>
      apiClient.get<ListGuestSessionsResponse>("/api/v1/guest-sessions/", {
        query: query as Record<string, string | number | boolean | undefined | null>,
        withApiKey: false,
      }),
    /** Get guest session by ID (x-guest-api-key for guests, or Staff JWT) */
    getById: (sessionId: string, guestApiKey?: string) =>
      apiClient.get<GuestSessionResponse>(
        `/api/v1/guest-sessions/${encodeURIComponent(sessionId)}`,
        guestApiKey
          ? {
              withApiKey: false,
              withAuth: false,
              headers: { "x-guest-api-key": guestApiKey },
            }
          : { withApiKey: false }
      ),
    /** Update guest session (RBAC: owner, manager, superadmin) */
    update: (sessionId: string, payload: UpdateGuestSessionRequest) =>
      apiClient.patch<GuestSessionResponse>(
        `/api/v1/guest-sessions/${encodeURIComponent(sessionId)}`,
        payload,
        { withApiKey: false }
      ),
    /** Delete guest session (RBAC: owner, manager, superadmin) */
    remove: (sessionId: string) =>
      apiClient.delete<DeleteGuestSessionResponse>(
        `/api/v1/guest-sessions/${encodeURIComponent(sessionId)}`,
        { withApiKey: false }
      ),
    /** Place new order in guest session (Guest API key, waiter, manager, owner) */
    placeOrder: (
      sessionId: string,
      payload: PlaceGuestOrderRequest,
      guestApiKey?: string
    ) =>
      apiClient.post<GuestOrderActionResponse>(
        `/api/v1/guest-sessions/${encodeURIComponent(sessionId)}/orders`,
        payload,
        guestApiKey
          ? {
              withApiKey: false,
              withAuth: false,
              headers: { "x-guest-api-key": guestApiKey },
            }
          : { withApiKey: false }
      ),
    /** Add items to existing order (RBAC: waiter, manager, owner) */
    addOrderItems: (
      sessionId: string,
      orderId: string,
      payload: AddGuestOrderItemsRequest
    ) =>
      apiClient.post<GuestOrderActionResponse>(
        `/api/v1/guest-sessions/${encodeURIComponent(sessionId)}/orders/${encodeURIComponent(orderId)}/items`,
        payload,
        { withApiKey: false }
      ),
    /** Update order status (RBAC: waiter, chef [ordered->preparing/rejected], manager, owner) */
    updateOrderStatus: (
      sessionId: string,
      orderId: string,
      payload: UpdateGuestOrderStatusRequest
    ) =>
      apiClient.patch<GuestOrderActionResponse>(
        `/api/v1/guest-sessions/${encodeURIComponent(sessionId)}/orders/${encodeURIComponent(orderId)}/status`,
        payload,
        { withApiKey: false }
      ),
    /** Update payment status (RBAC: billing, manager, owner) */
    updatePaymentStatus: (
      sessionId: string,
      payload: UpdateGuestPaymentStatusRequest
    ) =>
      apiClient.patch<GuestSessionResponse>(
        `/api/v1/guest-sessions/${encodeURIComponent(sessionId)}/payment-status`,
        payload,
        { withApiKey: false }
      ),
    /** Acknowledge waiter call (RBAC: waiter, manager, owner) */
    acknowledgeWaiterCall: (sessionId: string) =>
      apiClient.patch<GuestSessionResponse>(
        `/api/v1/guest-sessions/${encodeURIComponent(sessionId)}/call-waiter/acknowledge`,
        {},
        { withApiKey: false }
      ),
    /** Call waiter & notify manager + waiter staff (Guest API key or Staff JWT) */
    callWaiter: (
      sessionId: string,
      payload?: { reason?: string; note?: string },
      guestApiKey?: string
    ) =>
      apiClient.post<GuestSessionResponse>(
        `/api/v1/guest-sessions/${encodeURIComponent(sessionId)}/call-waiter`,
        payload ?? {},
        guestApiKey
          ? {
              withApiKey: false,
              withAuth: false,
              headers: { "x-guest-api-key": guestApiKey },
            }
          : { withApiKey: false }
      ),
    /** Get complete itemized guest bill (Guest API key or Staff JWT) */
    getBill: (sessionId: string, guestApiKey?: string) =>
      apiClient.get<GuestSessionBillResponse>(
        `/api/v1/guest-sessions/${encodeURIComponent(sessionId)}/bill`,
        guestApiKey
          ? {
              withApiKey: false,
              withAuth: false,
              headers: { "x-guest-api-key": guestApiKey },
            }
          : { withApiKey: false }
      ),
    /** Apply custom charges / discounts to one or multiple bills (RBAC: manager, billing, owner) */
    applyBillAdjustments: (payload: ApplyBillAdjustmentsRequest) =>
      apiClient.post<ApplyBillAdjustmentsResponse>(
        "/api/v1/guest-sessions/bill-adjustments/apply",
        payload,
        { withApiKey: false }
      ),
    /** Remove custom charge / discount from bill (RBAC: manager, billing, owner) */
    removeBillAdjustment: (sessionId: string, adjustmentId: string) =>
      apiClient.delete<GuestSessionResponse>(
        `/api/v1/guest-sessions/${encodeURIComponent(sessionId)}/bill-adjustments/${encodeURIComponent(adjustmentId)}`,
        { withApiKey: false }
      ),
    /** List past archived guest sessions from Cloudflare D1 (latest -> oldest) */
    historySessions: (query?: ListHistoryQuery) =>
      apiClient.get<ListHistorySessionsResponse>(
        "/api/v1/guest-sessions/history/sessions",
        {
          query: query as Record<string, string | number | boolean | undefined | null>,
          withApiKey: false,
        }
      ),
    /** List past archived orders from Cloudflare D1 (latest -> oldest) */
    historyOrders: (query?: ListHistoryQuery) =>
      apiClient.get<ListHistoryOrdersResponse>(
        "/api/v1/guest-sessions/history/orders",
        {
          query: query as Record<string, string | number | boolean | undefined | null>,
          withApiKey: false,
        }
      ),
    /** Get single archived order with full bill details from Cloudflare D1 */
    historyOrderById: (orderId: string) =>
      apiClient.get<HistoryOrderDetailResponse>(
        `/api/v1/guest-sessions/history/orders/${encodeURIComponent(orderId)}`,
        { withApiKey: false }
      ),
  },

  orders: {
    list: (query?: { status?: string; table?: string }) =>
      apiClient.get<unknown[]>("/api/v1/orders", { query }),
    create: (payload: {
      table: string;
      items: Array<{
        dishId: string;
        qty: number;
        customizations?: string[];
      }>;
      note?: string;
    }) => apiClient.post<unknown>("/api/v1/orders", payload, { withApiKey: false }),
    addItems: (
      orderId: string,
      items: Array<{ dishId: string; qty: number; customizations?: string[] }>
    ) =>
      apiClient.post<unknown>(
        `/api/v1/orders/${orderId}/items`,
        { items },
        { withApiKey: false }
      ),
    updateStatus: (orderId: string, status: "queued" | "preparing" | "ready" | "served") =>
      apiClient.patch<unknown>(`/api/v1/orders/${orderId}/status`, { status }),
  },

  bills: {
    list: (query?: { status?: string; date?: string; search?: string }) =>
      apiClient.get<unknown[]>("/api/v1/bills", { query }),
    createCustom: (payload: Record<string, unknown>) =>
      apiClient.post<unknown>("/api/v1/bills", payload),
    settle: (billId: string, payload?: { mode?: string }) =>
      apiClient.post<unknown>(`/api/v1/bills/${billId}/settle`, payload),
    getGstInvoice: (tableId: string) =>
      apiClient.get<unknown>(`/api/v1/bills/gst/${tableId}`, { withApiKey: false }),
  },

  qr: {
    list: (query?: { type?: "table" | "room" }) =>
      apiClient.get<unknown[]>("/api/v1/qr", { query }),
  },

  notifications: {
    list: () => apiClient.get<unknown[]>("/api/v1/notifications"),
    markAllRead: () => apiClient.post<void>("/api/v1/notifications/read-all"),
  },

  billing: {
    getPlans: () =>
      apiClient.get<unknown[]>("/api/v1/software-billing/plans", { withApiKey: false }),
    getInvoices: () => apiClient.get<unknown[]>("/api/v1/software-billing/invoices"),
    upgradePlan: (planId: string) =>
      apiClient.post<unknown>("/api/v1/software-billing/upgrade", { planId }),
    cancelSubscription: () =>
      apiClient.post<unknown>("/api/v1/software-billing/cancel"),
  },
} as const;
