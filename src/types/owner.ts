export type HotelServiceType = 'table_only' | 'room_only' | 'both';

export interface OwnerHotel {
  id: string;
  name: string;
  city: string;
  pinCode: string;
  fullAddress: string;
  serviceType: HotelServiceType;
  totalTables: number;
  totalRooms: number;
  managerName: string;
  managerEmail: string;
  status: 'Active' | 'Inactive';
}

export const INITIAL_OWNER_HOTELS: OwnerHotel[] = [
  {
    id: 'h1',
    name: 'The Grand Conservatory',
    city: 'Mumbai',
    pinCode: '400021',
    fullAddress: '14 Marine Drive, Nariman Point, Mumbai, Maharashtra',
    serviceType: 'both',
    totalTables: 24,
    totalRooms: 38,
    managerName: 'Aarav Mehta',
    managerEmail: 'aarav@grandconservatory.com',
    status: 'Active',
  },
  {
    id: 'h2',
    name: 'Emerald Courtyard',
    city: 'Pune',
    pinCode: '411001',
    fullAddress: '88 Koregaon Park, Lane 6, Pune, Maharashtra',
    serviceType: 'table_only',
    totalTables: 18,
    totalRooms: 0,
    managerName: 'Priya Nair',
    managerEmail: 'priya@emeraldcourtyard.com',
    status: 'Active',
  },
  {
    id: 'h3',
    name: 'Alabaster Heritage',
    city: 'Jaipur',
    pinCode: '302001',
    fullAddress: '21 Civil Lines Road, Near Raj Bhawan, Jaipur, Rajasthan',
    serviceType: 'room_only',
    totalTables: 0,
    totalRooms: 26,
    managerName: 'Rohan Verma',
    managerEmail: 'rohan@alabaster.com',
    status: 'Active',
  },
];

export function formatServiceType(type: HotelServiceType): string {
  switch (type) {
    case 'table_only':
      return 'Table only';
    case 'room_only':
      return 'Room only';
    case 'both':
    default:
      return 'Both';
  }
}
