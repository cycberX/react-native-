import type { ApiHotel, HotelServiceType } from '../api/registry';
import { storageGet, storageSet } from '../lib/storage';

export type { HotelServiceType };

export interface OwnerHotel {
  id: string;
  name: string;
  slug: string;
  city: string;
  pinCode: string;
  fullAddress: string;
  serviceType: HotelServiceType;
  totalTables: number;
  totalRooms: number;
  gstNo?: string;
  managerName: string;
  managerEmail?: string;
  status: 'Active' | 'Inactive';
}

const HOTEL_GST_MAP_KEY = 'socialdine_hotel_gst_map_v1';

export function getHotelGstMap(): Record<string, string> {
  try {
    const raw = storageGet(HOTEL_GST_MAP_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function saveHotelGst(hotelId: string, gstNo: string): void {
  const map = getHotelGstMap();
  const clean = gstNo.trim().toUpperCase();
  if (clean) map[hotelId] = clean;
  else delete map[hotelId];
  storageSet(HOTEL_GST_MAP_KEY, JSON.stringify(map));
}

export function mapApiHotelToOwnerHotel(hotel: ApiHotel): OwnerHotel {
  const gstMap = getHotelGstMap();
  return {
    id: hotel.id,
    name: hotel.name,
    slug: hotel.slug,
    city: hotel.city,
    pinCode: hotel.pinCode,
    fullAddress: hotel.fullAddress,
    serviceType: hotel.serviceType,
    totalTables: hotel.totalTables ?? 0,
    totalRooms: hotel.totalRooms ?? 0,
    gstNo: gstMap[hotel.id] || undefined,
    managerName: hotel.managerName || 'Assigned Manager',
    status: hotel.isActive ? 'Active' : 'Inactive',
  };
}

export function formatServiceType(type: HotelServiceType): string {
  switch (type) {
    case 'tables':
      return 'Table only';
    case 'rooms':
      return 'Room only';
    case 'both':
    default:
      return 'Both';
  }
}
