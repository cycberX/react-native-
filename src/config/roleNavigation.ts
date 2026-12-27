import { MaterialIcons } from '@expo/vector-icons';

export type UserRole =
  | 'superadmin'
  | 'owner'
  | 'manager'
  | 'receptionist'
  | 'billing'
  | 'waiter'
  | 'chef';

export type IconName = React.ComponentProps<typeof MaterialIcons>['name'];

export interface SidebarItem {
  key: string;
  label: string;
  bottomLabel?: string;
  icon: IconName;
  badge?: string;
  section?: string;
}

export interface RoleConfig {
  role: UserRole;
  label: string;
  subtitle: string;
  accentColor: string;
  accentBg: string;
  defaultRoute: string;
  bottomNavKeys: string[];
  navItems: SidebarItem[];
}

/**
 * Role-based navigation strictly derived from Socialdine OpenAPI RBAC spec
 * Source: https://socialdine-backend.onrender.com/docs/json
 */
export const ROLE_CONFIGS: Record<UserRole, RoleConfig> = {
  owner: {
    role: 'owner',
    label: 'Owner',
    subtitle: 'Full Hotel & Branch Control',
    accentColor: '#003629',
    accentBg: '#DCE5DF',
    defaultRoute: 'owner_dashboard',
    bottomNavKeys: [
      'owner_dashboard',
      'owner_billing',
      'owner_profile',
      'owner_settings',
    ],
    navItems: [
      { key: 'owner_dashboard', label: 'Home', bottomLabel: 'Home', icon: 'home', section: 'Owner' },
      { key: 'owner_hotels', label: 'Hotels', bottomLabel: 'Hotels', icon: 'apartment', section: 'Owner' },
      { key: 'owner_billing', label: 'Bill', bottomLabel: 'Bill', icon: 'receipt-long', section: 'Owner' },
      { key: 'owner_profile', label: 'Profile', bottomLabel: 'Profile', icon: 'person-outline', section: 'Account' },
      { key: 'owner_settings', label: 'Settings', bottomLabel: 'Settings', icon: 'settings', section: 'Account' },
    ],
  },
  manager: {
    role: 'manager',
    label: 'Manager',
    subtitle: 'Hotel & Branch Management',
    accentColor: '#1B4D3E',
    accentBg: '#DCE5DF',
    defaultRoute: 'manager_dashboard',
    bottomNavKeys: [
      'manager_dashboard',
      'manager_menu',
      'manager_bills',
      'manager_staff',
      'manager_profile',
    ],
    navItems: [
      { key: 'manager_dashboard', label: 'Overview', bottomLabel: 'Home', icon: 'dashboard', section: 'Workspace' },
      { key: 'manager_categories', label: 'Category', bottomLabel: 'Category', icon: 'category', section: 'Menu' },
      { key: 'manager_menu', label: 'Menu', bottomLabel: 'Menu', icon: 'restaurant-menu', section: 'Menu' },
      { key: 'manager_bills', label: 'Bills', bottomLabel: 'Bills', icon: 'receipt-long', section: 'Operations', badge: 'Live' },
      { key: 'manager_qr', label: 'QR Codes', bottomLabel: 'QR', icon: 'qr-code-2', section: 'Operations' },
      { key: 'manager_staff', label: 'Staff & Role', bottomLabel: 'Staff', icon: 'groups', section: 'Team' },
      { key: 'manager_attendance', label: 'Attendance', bottomLabel: 'Attend', icon: 'fact-check', section: 'Team' },
      { key: 'manager_profile', label: 'Profile', bottomLabel: 'Profile', icon: 'person-outline', section: 'Account' },
      { key: 'manager_settings', label: 'Settings', bottomLabel: 'Settings', icon: 'settings', section: 'Account' },
    ],
  },
  receptionist: {
    role: 'receptionist',
    label: 'Receptionist',
    subtitle: 'Front Desk & Guest Check-in',
    accentColor: '#2151DA',
    accentBg: '#DCE1FF',
    defaultRoute: 'receptionist_dashboard',
    bottomNavKeys: [
      'receptionist_dashboard',
      'receptionist_sessions',
      'receptionist_billing',
      'receptionist_profile',
    ],
    navItems: [
      { key: 'receptionist_dashboard', label: 'Front Desk', bottomLabel: 'Desk', icon: 'room-service', section: 'Workspace' },
      { key: 'receptionist_sessions', label: 'Guest Sessions', bottomLabel: 'Guests', icon: 'people-outline', section: 'Operations' },
      { key: 'receptionist_billing', label: 'Billing View', bottomLabel: 'Billing', icon: 'receipt-long', section: 'Finance' },
      { key: 'receptionist_profile', label: 'Profile', bottomLabel: 'Profile', icon: 'person-outline', section: 'Account' },
      { key: 'receptionist_settings', label: 'Settings', bottomLabel: 'Settings', icon: 'settings', section: 'Account' },
    ],
  },
  billing: {
    role: 'billing',
    label: 'Billing',
    subtitle: 'Invoices, Payments & Refunds',
    accentColor: '#8C4F1A',
    accentBg: '#FFDBCA',
    defaultRoute: 'billing_dashboard',
    bottomNavKeys: [
      'billing_dashboard',
      'billing_sessions',
      'billing_all_bills',
      'billing_records',
      'billing_profile',
    ],
    navItems: [
      { key: 'billing_dashboard', label: 'Billing Desk', bottomLabel: 'Desk', icon: 'account-balance-wallet', section: 'Workspace' },
      { key: 'billing_sessions', label: 'Payment Status', bottomLabel: 'Payments', icon: 'payments', section: 'Operations', badge: 'Live' },
      { key: 'billing_all_bills', label: 'All Bills', bottomLabel: 'Bills', icon: 'receipt', section: 'Operations' },
      { key: 'billing_create_bill', label: 'Create Custom Bill', bottomLabel: 'Create', icon: 'post-add', section: 'Operations' },
      { key: 'billing_records', label: 'Records & Receipts', bottomLabel: 'Records', icon: 'receipt-long', section: 'Finance' },
      { key: 'billing_profile', label: 'Profile', bottomLabel: 'Profile', icon: 'person-outline', section: 'Account' },
      { key: 'billing_settings', label: 'Settings', bottomLabel: 'Settings', icon: 'settings', section: 'Account' },
    ],
  },
  waiter: {
    role: 'waiter',
    label: 'Waiter',
    subtitle: 'Tables, Orders & Service Calls',
    accentColor: '#9B4500',
    accentBg: '#FFDBCA',
    defaultRoute: 'waiter_dashboard',
    bottomNavKeys: [
      'waiter_dashboard',
      'waiter_tables',
      'waiter_orders',
      'waiter_calls',
      'waiter_profile',
    ],
    navItems: [
      { key: 'waiter_dashboard', label: 'Overview', bottomLabel: 'Home', icon: 'dashboard', section: 'Workspace' },
      { key: 'waiter_tables', label: 'Live Tables', bottomLabel: 'Tables', icon: 'table-restaurant', section: 'Service', badge: 'Live' },
      { key: 'waiter_orders', label: 'Live Orders', bottomLabel: 'Orders', icon: 'room-service', section: 'Service' },
      { key: 'waiter_calls', label: 'Waiter Calls', bottomLabel: 'Calls', icon: 'notifications-active', section: 'Service' },
      { key: 'waiter_profile', label: 'Profile', bottomLabel: 'Profile', icon: 'person-outline', section: 'Account' },
      { key: 'waiter_settings', label: 'Settings', bottomLabel: 'Settings', icon: 'settings', section: 'Account' },
    ],
  },
  chef: {
    role: 'chef',
    label: 'Chef',
    subtitle: 'Kitchen Orders & Food Menu',
    accentColor: '#4C221C',
    accentBg: '#FFDAD6',
    defaultRoute: 'chef_dashboard',
    bottomNavKeys: [
      'chef_dashboard',
      'chef_orders',
      'chef_menu',
      'chef_profile',
    ],
    navItems: [
      { key: 'chef_dashboard', label: 'Kitchen Overview', bottomLabel: 'Kitchen', icon: 'soup-kitchen', section: 'Workspace' },
      { key: 'chef_orders', label: 'Kitchen Orders', bottomLabel: 'Orders', icon: 'local-dining', section: 'Kitchen', badge: 'Live' },
      { key: 'chef_menu', label: 'Menu Items', bottomLabel: 'Menu', icon: 'restaurant-menu', section: 'Menu' },
      { key: 'chef_categories', label: 'Categories', bottomLabel: 'Groups', icon: 'category', section: 'Menu' },
      { key: 'chef_profile', label: 'Profile', bottomLabel: 'Profile', icon: 'person-outline', section: 'Account' },
      { key: 'chef_settings', label: 'Settings', bottomLabel: 'Settings', icon: 'settings', section: 'Account' },
    ],
  },
  superadmin: {
    role: 'superadmin',
    label: 'Superadmin',
    subtitle: 'Platform Administration',
    accentColor: '#003629',
    accentBg: '#DCE5DF',
    defaultRoute: 'superadmin_dashboard',
    bottomNavKeys: [
      'superadmin_dashboard',
      'superadmin_hotels',
      'superadmin_audit',
      'superadmin_waitlist',
    ],
    navItems: [
      { key: 'superadmin_dashboard', label: 'Platform Overview', bottomLabel: 'Home', icon: 'admin-panel-settings', section: 'Platform' },
      { key: 'superadmin_hotels', label: 'All Hotels', bottomLabel: 'Hotels', icon: 'apartment', section: 'Platform' },
      { key: 'superadmin_blogs', label: 'Blogs', bottomLabel: 'Blogs', icon: 'article', section: 'Content' },
      { key: 'superadmin_waitlist', label: 'Waitlist', bottomLabel: 'Waitlist', icon: 'hourglass-top', section: 'Growth' },
      { key: 'superadmin_feedback', label: 'Feedback', bottomLabel: 'Feedback', icon: 'feedback', section: 'Growth' },
      { key: 'superadmin_subscribers', label: 'Subscribers', bottomLabel: 'Emails', icon: 'mark-email-read', section: 'Growth' },
      { key: 'superadmin_audit', label: 'Audit Logs', bottomLabel: 'Audit', icon: 'security', section: 'System' },
      { key: 'superadmin_profile', label: 'Profile', bottomLabel: 'Profile', icon: 'person-outline', section: 'Account' },
      { key: 'superadmin_settings', label: 'Settings', bottomLabel: 'Settings', icon: 'settings', section: 'Account' },
    ],
  },
};

export const ALL_ROLES: UserRole[] = [
  'owner',
  'manager',
  'receptionist',
  'billing',
  'waiter',
  'chef',
  'superadmin',
];
