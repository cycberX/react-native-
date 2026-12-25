import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import {
  apiRegistry,
  type ApiCategory,
  type ApiHotel,
  type ApiMenuItem,
  type ApiStaffMember,
  type CreateHotelRequest,
  type CreateMenuItemRequest,
  type CreateStaffRequest,
  type StaffRole,
  type UpdateHotelRequest,
  type UpdateMenuItemRequest,
} from "../api";
import { storageGet, storageRemove, storageSet } from "../lib/storage";
import type { TableOrderStatus } from "../lib/tableStatus";

export type HotelProperty = ApiHotel;
export type MenuCategory = ApiCategory;
export type MenuDish = ApiMenuItem;

export interface KitchenOrder {
  id: string;
  table: string;
  station: string;
  remainingSeconds: number;
  urgent: boolean;
  status: "queued" | "preparing" | "ready";
  items: string[];
  note?: string;
}

export interface BillRecord {
  id: string;
  date: string;
  time: string;
  guest: string;
  mode: string;
  amount: string;
  status: "Pending" | "Settled";
}

const ACTIVE_HOTEL_KEY = "socialdine_active_hotel_id_v1";
const TABLE_STATUSES_KEY = "socialdine_table_statuses_v1";

function loadActiveHotelId(): string {
  try {
    return storageGet(ACTIVE_HOTEL_KEY) ?? "";
  } catch {
    return "";
  }
}

function loadTableStatuses(): Record<string, TableOrderStatus> {
  try {
    const raw = storageGet(TABLE_STATUSES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, TableOrderStatus>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

interface AppDataContextValue {
  activeHotelId: string;
  setActiveHotelId: (hotelId: string) => void;

  hotels: HotelProperty[];
  hotelsLoading: boolean;
  refreshHotels: () => Promise<HotelProperty[]>;
  addHotel: (hotel: CreateHotelRequest) => Promise<string | undefined>;
  updateHotel: (hotelId: string, patch: UpdateHotelRequest) => Promise<string | undefined>;
  deleteHotel: (hotelId: string) => Promise<string | undefined>;

  categories: MenuCategory[];
  categoriesLoading: boolean;
  refreshCategories: (hotelId: string, search?: string) => Promise<MenuCategory[]>;
  addCategory: (hotelId: string, name: string) => Promise<string | undefined>;
  updateCategory: (categoryId: string, hotelId: string, name: string) => Promise<string | undefined>;
  deleteCategory: (categoryId: string, hotelId: string) => Promise<string | undefined>;

  dishes: MenuDish[];
  dishesLoading: boolean;
  refreshDishes: (hotelId: string, categoryId?: string, search?: string) => Promise<MenuDish[]>;
  addDish: (payload: CreateMenuItemRequest) => Promise<string | undefined>;
  updateDish: (itemId: string, patch: UpdateMenuItemRequest) => Promise<string | undefined>;
  deleteDish: (itemId: string, hotelId: string) => Promise<string | undefined>;

  staff: ApiStaffMember[];
  staffLoading: boolean;
  refreshStaff: (hotelId: string, role?: StaffRole) => Promise<ApiStaffMember[]>;
  addStaff: (payload: CreateStaffRequest) => Promise<string | undefined>;
  updateStaffRole: (staffId: string, hotelId: string, role: StaffRole) => Promise<string | undefined>;
  deleteStaff: (staffId: string, hotelId: string) => Promise<string | undefined>;

  orders: KitchenOrder[];
  setOrders: React.Dispatch<React.SetStateAction<KitchenOrder[]>>;

  bills: BillRecord[];
  settleBill: (id: string) => void;
  createBill: (bill: Omit<BillRecord, "id">) => void;

  tableStatuses: Record<string, TableOrderStatus>;
  updateTableStatus: (tableKey: string, status: TableOrderStatus) => void;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [activeHotelId, setActiveHotelIdState] = useState<string>(() =>
    loadActiveHotelId()
  );
  const [hotels, setHotels] = useState<HotelProperty[]>([]);
  const [hotelsLoading, setHotelsLoading] = useState(false);

  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(false);
  const [dishes, setDishes] = useState<MenuDish[]>([]);
  const [dishesLoading, setDishesLoading] = useState(false);
  const [staff, setStaff] = useState<ApiStaffMember[]>([]);
  const [staffLoading, setStaffLoading] = useState(false);
  const [orders, setOrders] = useState<KitchenOrder[]>([]);
  const [bills, setBills] = useState<BillRecord[]>([]);
  const [tableStatuses, setTableStatuses] = useState<Record<string, TableOrderStatus>>(() =>
    loadTableStatuses()
  );

  const updateTableStatus = useCallback((tableKey: string, status: TableOrderStatus) => {
    setTableStatuses((prev) => {
      const next = { ...prev, [tableKey]: status };
      try {
        storageSet(TABLE_STATUSES_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const setActiveHotelId = useCallback((hotelId: string) => {
    setActiveHotelIdState(hotelId);
    try {
      if (hotelId) {
        storageSet(ACTIVE_HOTEL_KEY, hotelId);
      } else {
        storageRemove(ACTIVE_HOTEL_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const refreshHotels = useCallback(async () => {
    setHotelsLoading(true);
    try {
      const res = await apiRegistry.hotels.list();
      const list = Array.isArray(res.data) ? res.data : [];
      setHotels(list);
      if (list.length > 0 && !loadActiveHotelId()) {
        setActiveHotelId(list[0].id);
      }
      return list;
    } finally {
      setHotelsLoading(false);
    }
  }, [setActiveHotelId]);

  const addHotel = useCallback(
    async (hotel: CreateHotelRequest) => {
      const res = await apiRegistry.hotels.create(hotel);
      if (res.data?.hotel) {
        setHotels((prev) => [res.data.hotel, ...prev]);
        setActiveHotelId(res.data.hotel.id);
      }
      return res.message;
    },
    [setActiveHotelId]
  );

  const updateHotel = useCallback(
    async (hotelId: string, patch: UpdateHotelRequest) => {
      const res = await apiRegistry.hotels.update(hotelId, patch);
      if (res.data) {
        setHotels((prev) =>
          prev.map((h) => (h.id === hotelId ? res.data : h))
        );
      }
      return res.message;
    },
    []
  );

  const deleteHotel = useCallback(async (hotelId: string) => {
    const res = await apiRegistry.hotels.remove(hotelId);
    setHotels((prev) => prev.filter((h) => h.id !== hotelId));
    return res.message;
  }, []);

  const refreshCategories = useCallback(
    async (hotelId: string, search?: string) => {
      if (!hotelId) {
        setCategories([]);
        return [];
      }
      setCategoriesLoading(true);
      try {
        const res = await apiRegistry.categories.list({
          hotelId,
          ...(search ? { search } : {}),
        });
        const list = Array.isArray(res.data) ? res.data : [];
        setCategories(list);
        return list;
      } finally {
        setCategoriesLoading(false);
      }
    },
    []
  );

  const addCategory = useCallback(async (hotelId: string, name: string) => {
    const res = await apiRegistry.categories.create({ hotelId, name });
    if (res.data) {
      setCategories((prev) => [res.data, ...prev]);
    }
    return res.message;
  }, []);

  const updateCategory = useCallback(
    async (categoryId: string, hotelId: string, name: string) => {
      const res = await apiRegistry.categories.update(categoryId, {
        hotelId,
        name,
      });
      if (res.data) {
        setCategories((prev) =>
          prev.map((c) => (c.id === categoryId ? res.data : c))
        );
      }
      return res.message;
    },
    []
  );

  const deleteCategory = useCallback(
    async (categoryId: string, hotelId: string) => {
      const res = await apiRegistry.categories.remove(categoryId, hotelId);
      setCategories((prev) => prev.filter((c) => c.id !== categoryId));
      return res.message;
    },
    []
  );

  const refreshDishes = useCallback(
    async (hotelId: string, categoryId?: string, search?: string) => {
      if (!hotelId) {
        setDishes([]);
        return [];
      }
      setDishesLoading(true);
      try {
        const res = await apiRegistry.menu.list({
          hotelId,
          ...(categoryId ? { categoryId } : {}),
          ...(search ? { search } : {}),
          limit: 100,
        });
        const items = Array.isArray(res.data?.items) ? res.data.items : [];
        setDishes(items);
        return items;
      } finally {
        setDishesLoading(false);
      }
    },
    []
  );

  const addDish = useCallback(async (payload: CreateMenuItemRequest) => {
    const res = await apiRegistry.menu.create(payload);
    if (res.data) {
      setDishes((prev) => [res.data, ...prev]);
    }
    return res.message;
  }, []);

  const updateDish = useCallback(
    async (itemId: string, patch: UpdateMenuItemRequest) => {
      const res = await apiRegistry.menu.update(itemId, patch);
      if (res.data) {
        setDishes((prev) =>
          prev.map((d) => (d.id === itemId ? res.data : d))
        );
      }
      return res.message;
    },
    []
  );

  const deleteDish = useCallback(async (itemId: string, hotelId: string) => {
    const res = await apiRegistry.menu.remove(itemId, hotelId);
    setDishes((prev) => prev.filter((d) => d.id !== itemId));
    return res.message;
  }, []);

  const refreshStaff = useCallback(async (hotelId: string, role?: StaffRole) => {
    if (!hotelId) {
      setStaff([]);
      return [];
    }
    setStaffLoading(true);
    try {
      const res = await apiRegistry.staff.list({
        hotelId,
        ...(role ? { role } : {}),
      });
      const list = Array.isArray(res.data) ? res.data : [];
      setStaff(list);
      return list;
    } finally {
      setStaffLoading(false);
    }
  }, []);

  const addStaff = useCallback(async (payload: CreateStaffRequest) => {
    const res = await apiRegistry.staff.create(payload);
    if (res.data) {
      setStaff((prev) => [res.data, ...prev]);
    }
    return res.message;
  }, []);

  const updateStaffRole = useCallback(
    async (staffId: string, hotelId: string, role: StaffRole) => {
      const res = await apiRegistry.staff.updateRole(staffId, { hotelId, role });
      if (res.data) {
        setStaff((prev) =>
          prev.map((m) => (m.id === staffId ? res.data : m))
        );
      }
      return res.message;
    },
    []
  );

  const deleteStaff = useCallback(async (staffId: string, hotelId: string) => {
    const res = await apiRegistry.staff.remove(staffId, hotelId);
    setStaff((prev) => prev.filter((m) => m.id !== staffId));
    return res.message;
  }, []);

  const settleBill = useCallback((id: string) => {
    setBills((prev) =>
      prev.map((b) => (b.id === id ? { ...b, status: "Settled" } : b))
    );
  }, []);

  const createBill = useCallback((bill: Omit<BillRecord, "id">) => {
    setBills((prev) => [
      { ...bill, id: `BILL-${Math.floor(910 + Math.random() * 80)}` },
      ...prev,
    ]);
  }, []);

  return (
    <AppDataContext.Provider
      value={{
        activeHotelId,
        setActiveHotelId,
        hotels,
        hotelsLoading,
        refreshHotels,
        addHotel,
        updateHotel,
        deleteHotel,
        categories,
        categoriesLoading,
        refreshCategories,
        addCategory,
        updateCategory,
        deleteCategory,
        dishes,
        dishesLoading,
        refreshDishes,
        addDish,
        updateDish,
        deleteDish,
        staff,
        staffLoading,
        refreshStaff,
        addStaff,
        updateStaffRole,
        deleteStaff,
        orders,
        setOrders,
        bills,
        settleBill,
        createBill,
        tableStatuses,
        updateTableStatus,
      }}
    >
      {children}
    </AppDataContext.Provider>
  );
}

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) {
    throw new Error("useAppData must be used within an AppDataProvider");
  }
  return ctx;
}
