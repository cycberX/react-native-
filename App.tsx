import React, { useCallback, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Alata_400Regular } from '@expo-google-fonts/alata';
import {
  InstrumentSans_400Regular,
  InstrumentSans_500Medium,
  InstrumentSans_600SemiBold,
  InstrumentSans_700Bold,
} from '@expo-google-fonts/instrument-sans';
import {
  SplineSansMono_400Regular,
  SplineSansMono_500Medium,
} from '@expo-google-fonts/spline-sans-mono';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { apiRegistry, getApiErrorMessage } from './src/api';
import { AnimatedSplashScreen } from './src/components/AnimatedSplashScreen';
import { MaintenanceWarningModal } from './src/components/MaintenanceWarningModal';
import { RoleSidebarShell } from './src/components/RoleSidebarShell';
import { ScreenTransition } from './src/components/ScreenTransition';
import { ROLE_CONFIGS, UserRole } from './src/config/roleNavigation';
import { AppDataProvider } from './src/context/AppDataContext';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { RealtimeProvider, useRealtime } from './src/context/RealtimeContext';
import { SystemStatusProvider, useSystemStatus } from './src/context/SystemStatusContext';
import { ForgotPasswordScreen } from './src/screens/auth/ForgotPasswordScreen';
import { LoginScreen } from './src/screens/auth/LoginScreen';
import { OtpVerificationScreen } from './src/screens/auth/OtpVerificationScreen';
import { ResetPasswordScreen } from './src/screens/auth/ResetPasswordScreen';
import { SignupScreen } from './src/screens/auth/SignupScreen';
import { BillingDashboardScreen } from './src/screens/billing/BillingDashboardScreen';
import { BillingRecordsScreen } from './src/screens/billing/BillingRecordsScreen';
import { BillingSessionsScreen } from './src/screens/billing/BillingSessionsScreen';
import { ChefDashboardScreen } from './src/screens/chef/ChefDashboardScreen';
import { ChefOrdersScreen } from './src/screens/chef/ChefOrdersScreen';
import { ReceptionistDashboardScreen } from './src/screens/receptionist/ReceptionistDashboardScreen';
import { ReceptionistSessionsScreen } from './src/screens/receptionist/ReceptionistSessionsScreen';
import { ManagerAttendanceScreen } from './src/screens/manager/ManagerAttendanceScreen';
import { ManagerBillDetailScreen } from './src/screens/manager/ManagerBillDetailScreen';
import { ManagerBillsScreen } from './src/screens/manager/ManagerBillsScreen';
import { ManagerCategoriesScreen } from './src/screens/manager/ManagerCategoriesScreen';
import { ManagerCreateBillScreen } from './src/screens/manager/ManagerCreateBillScreen';
import { ManagerDashboardScreen } from './src/screens/manager/ManagerDashboardScreen';
import { ManagerMenuScreen } from './src/screens/manager/ManagerMenuScreen';
import { ManagerProfileScreen } from './src/screens/manager/ManagerProfileScreen';
import { ManagerQrCodesScreen } from './src/screens/manager/ManagerQrCodesScreen';
import { ManagerStaffScreen } from './src/screens/manager/ManagerStaffScreen';
import { OwnerBillingScreen } from './src/screens/owner/OwnerBillingScreen';
import { OwnerCreateHotelScreen } from './src/screens/owner/OwnerCreateHotelScreen';
import { OwnerDashboardScreen } from './src/screens/owner/OwnerDashboardScreen';
import { OwnerHotelDetailScreen } from './src/screens/owner/OwnerHotelDetailScreen';
import { OwnerHotelsScreen } from './src/screens/owner/OwnerHotelsScreen';
import { OwnerProfileScreen } from './src/screens/owner/OwnerProfileScreen';
import { OwnerSettingsScreen } from './src/screens/owner/OwnerSettingsScreen';
import { MaintenanceScreen } from './src/screens/shared/MaintenanceScreen';
import { NetworkErrorScreen } from './src/screens/shared/NetworkErrorScreen';
import { RolePlaceholderScreen } from './src/screens/shared/RolePlaceholderScreen';
import { WaiterCallsScreen } from './src/screens/waiter/WaiterCallsScreen';
import { WaiterDashboardScreen } from './src/screens/waiter/WaiterDashboardScreen';
import { WaiterLiveOrdersScreen } from './src/screens/waiter/WaiterLiveOrdersScreen';
import { WaiterLiveTablesScreen } from './src/screens/waiter/WaiterLiveTablesScreen';
import { WaiterTakeOrderScreen } from './src/screens/waiter/WaiterTakeOrderScreen';
import { BillRecord } from './src/types/bills';
import { mapApiHotelToOwnerHotel, OwnerHotel } from './src/types/owner';

type AuthRoute = 'login' | 'signup' | 'forgotPassword' | 'verifyOtp' | 'resetPassword';

const queryClient = new QueryClient();

function normalizeAppRole(raw?: string): UserRole {
  const normalized = (raw || '').trim().toLowerCase();
  if (normalized === 'biller') return 'billing';
  if (normalized && normalized in ROLE_CONFIGS) {
    return normalized as UserRole;
  }
  // Never fall back to 'owner' or 'manager' for unknown/missing roles
  return 'billing';
}

function AppContent() {
  const { user, isAuthenticated, isHydrated, login, signup, logout } = useAuth();
  const { updateGuestPaymentStatus } = useRealtime();
  const { isOffline, maintenance, warning, dismissWarning, recheck } = useSystemStatus();
  const [showSplash, setShowSplash] = useState(true);
  const [authRoute, setAuthRoute] = useState<AuthRoute>('login');
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [resetToken, setResetToken] = useState('');

  const [activeRoute, setActiveRoute] = useState<string>(ROLE_CONFIGS.owner.defaultRoute);

  // Real Owner Hotels state from GET /api/v1/hotels/
  const [hotels, setHotels] = useState<OwnerHotel[]>([]);
  const [hotelsLoading, setHotelsLoading] = useState(false);
  const [hotelsRefreshing, setHotelsRefreshing] = useState(false);
  const [hotelsError, setHotelsError] = useState<string | null>(null);
  const [deletingHotelId, setDeletingHotelId] = useState<string | null>(null);

  const [selectedHotel, setSelectedHotel] = useState<OwnerHotel | null>(null);
  const [editingHotel, setEditingHotel] = useState<OwnerHotel | null>(null);
  const [isInHotelDashboard, setIsInHotelDashboard] = useState(false);
  const [previousRoute, setPreviousRoute] = useState<string>('owner_dashboard');

  const [selectedBill, setSelectedBill] = useState<BillRecord | null>(null);
  const [selectedWaiterTable, setSelectedWaiterTable] = useState<string>('T-01');

  const [fontsLoaded] = useFonts({
    Alata_400Regular,
    InstrumentSans_400Regular,
    InstrumentSans_500Medium,
    InstrumentSans_600SemiBold,
    InstrumentSans_700Bold,
    SplineSansMono_400Regular,
    SplineSansMono_500Medium,
  });

  const role = normalizeAppRole(user?.role);
  const effectiveRole: UserRole =
    role === 'owner' && isInHotelDashboard ? 'manager' : role;

  const fetchOwnerHotels = useCallback(async (isRefresh = false) => {
    if (isRefresh) setHotelsRefreshing(true);
    else setHotelsLoading(true);
    setHotelsError(null);
    try {
      const res = await apiRegistry.hotels.list();
      const mapped = (res.data ?? []).map(mapApiHotelToOwnerHotel);
      setHotels(mapped);
    } catch (err) {
      setHotelsError(getApiErrorMessage(err, 'Failed to load hotels.'));
    } finally {
      setHotelsLoading(false);
      setHotelsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated && user?.role) {
      const nextRole = normalizeAppRole(user.role);
      if (nextRole !== 'owner') {
        setIsInHotelDashboard(false);
      }
      setActiveRoute(ROLE_CONFIGS[nextRole].defaultRoute);
      if (nextRole === 'owner') {
        void fetchOwnerHotels(false);
      } else if (user.hotelId) {
        // Hydrate full hotel details (tables/rooms/city/name) for manager, waiter, billing, chef, receptionist
        void apiRegistry.hotels
          .getById(user.hotelId)
          .then((res) => {
            if (res.data) {
              setSelectedHotel(mapApiHotelToOwnerHotel(res.data));
            }
          })
          .catch(() => {
            if (user.hotel) {
              setSelectedHotel({
                id: user.hotel.id,
                name: user.hotel.name,
                slug: user.hotel.slug,
                city: '',
                pinCode: '',
                fullAddress: '',
                serviceType: 'both',
                totalTables: 0,
                totalRooms: 0,
                managerName: user.name,
                status: 'Active',
              });
            }
          });
      }
    } else if (!isAuthenticated) {
      setHotels([]);
      setSelectedHotel(null);
      setEditingHotel(null);
      setIsInHotelDashboard(false);
    }
  }, [isAuthenticated, user?.role, user?.hotelId, user?.hotel, user?.name, fetchOwnerHotels]);

  if (showSplash || !fontsLoaded || !isHydrated) {
    return (
      <>
        <AnimatedSplashScreen
          ready={fontsLoaded && isHydrated}
          onFinish={() => setShowSplash(false)}
        />
        <StatusBar style="light" />
      </>
    );
  }

  if (isOffline) {
    return (
      <>
        <NetworkErrorScreen onRetry={recheck} />
        <StatusBar style="dark" />
      </>
    );
  }

  if (maintenance.active) {
    return (
      <>
        <MaintenanceScreen
          title={maintenance.title}
          message={maintenance.message}
          estimatedBackAt={maintenance.estimatedBackAt}
          onRetry={recheck}
        />
        <StatusBar style="dark" />
      </>
    );
  }

  const handleSignIn = async ({ email, password }: { email: string; password: string }) => {
    const loggedInUser = await login(email, password);
    const nextRole = normalizeAppRole(loggedInUser.role);
    setActiveRoute(ROLE_CONFIGS[nextRole].defaultRoute);
  };

  const handleSignup = async (data: {
    ownerName: string;
    email: string;
    password: string;
  }) => {
    await signup({
      name: data.ownerName,
      email: data.email,
      password: data.password,
    });
  };

  const handleForgotPassword = async (email: string) => {
    setRecoveryEmail(email);
    await apiRegistry.auth.forgotPassword({ email });
  };

  const handleVerifyOtp = async (otp: string) => {
    const res = await apiRegistry.auth.verifyOtp({
      email: recoveryEmail,
      otp,
      purpose: 'password-reset',
    });
    if (res.resetToken) {
      setResetToken(res.resetToken);
    }
  };

  const handleResendOtp = async () => {
    if (!recoveryEmail) return;
    await apiRegistry.auth.forgotPassword({ email: recoveryEmail });
  };

  const handleResetPassword = async (newPassword: string) => {
    if (!resetToken) {
      throw new Error('Reset session expired. Please request a new OTP code.');
    }
    await apiRegistry.auth.resetPassword({
      resetToken,
      newPassword,
    });
    setResetToken('');
  };

  const handleSignOut = () => {
    void logout();
    setAuthRoute('login');
  };

  const openCreateHotel = (fromRoute: string) => {
    setEditingHotel(null);
    setPreviousRoute(fromRoute);
    setActiveRoute('owner_create_hotel');
  };

  const openEditHotel = (hotel: OwnerHotel, fromRoute: string) => {
    setEditingHotel(hotel);
    setPreviousRoute(fromRoute);
    setActiveRoute('owner_create_hotel');
  };

  const openHotelDashboard = (hotel: OwnerHotel, fromRoute: string) => {
    setSelectedHotel(hotel);
    setPreviousRoute(fromRoute);
    setIsInHotelDashboard(true);
    setActiveRoute(ROLE_CONFIGS.manager.defaultRoute);
  };

  const handleBackToOwnerDashboard = () => {
    setIsInHotelDashboard(false);
    setSelectedHotel(null);
    setEditingHotel(null);
    setActiveRoute(ROLE_CONFIGS.owner.defaultRoute);
  };

  const handleCreateHotel = (newHotel: OwnerHotel) => {
    setHotels((prev) => [newHotel, ...prev]);
    setEditingHotel(null);
    setActiveRoute(previousRoute);
    Alert.alert('Hotel created', `${newHotel.name} has been added to your workspace.`);
  };

  const handleUpdateHotel = (updatedHotel: OwnerHotel) => {
    setHotels((prev) => prev.map((h) => (h.id === updatedHotel.id ? updatedHotel : h)));
    if (selectedHotel?.id === updatedHotel.id) {
      setSelectedHotel(updatedHotel);
    }
    setEditingHotel(null);
    setActiveRoute(previousRoute);
    Alert.alert('Hotel updated', `${updatedHotel.name} has been updated.`);
  };

  const handleDeleteHotel = async (hotelId: string) => {
    setDeletingHotelId(hotelId);
    try {
      await apiRegistry.hotels.remove(hotelId);
      setHotels((prev) => prev.filter((h) => h.id !== hotelId));
      if (selectedHotel?.id === hotelId) {
        setSelectedHotel(null);
        setActiveRoute('owner_dashboard');
      }
      Alert.alert('Hotel deleted', 'The hotel has been removed.');
    } catch (err) {
      Alert.alert('Delete failed', getApiErrorMessage(err, 'Could not delete hotel.'));
    } finally {
      setDeletingHotelId(null);
    }
  };

  const handleMarkBillPaid = async (billId: string) => {
    if (selectedBill?.sessionId) {
      try {
        await updateGuestPaymentStatus(selectedBill.sessionId, { paymentStatus: 'paid' });
        setSelectedBill((prev) => (prev ? { ...prev, status: 'Paid' } : prev));
      } catch (err) {
        Alert.alert('Update failed', getApiErrorMessage(err, 'Could not update payment status.'));
      }
      return;
    }
    setSelectedBill((prev) => (prev && prev.id === billId ? { ...prev, status: 'Paid' } : prev));
  };

  const handleCreateBill = (newBill: BillRecord) => {
    setSelectedBill(newBill);
    setActiveRoute('manager_bill_detail');
  };

  const renderAuth = () => {
    switch (authRoute) {
      case 'signup':
        return (
          <SignupScreen
            onSignup={handleSignup}
            onNavigateToLogin={() => setAuthRoute('login')}
          />
        );
      case 'forgotPassword':
        return (
          <ForgotPasswordScreen
            initialEmail={recoveryEmail}
            onSendCode={handleForgotPassword}
            onContinueToOtp={(email) => {
              setRecoveryEmail(email);
              setAuthRoute('verifyOtp');
            }}
            onBackToLogin={() => setAuthRoute('login')}
          />
        );
      case 'verifyOtp':
        return (
          <OtpVerificationScreen
            email={recoveryEmail || 'you@hotelgroup.com'}
            onVerifyOtp={handleVerifyOtp}
            onResendOtp={handleResendOtp}
            onContinueToReset={() => setAuthRoute('resetPassword')}
            onBackToForgot={() => setAuthRoute('forgotPassword')}
            onBackToLogin={() => setAuthRoute('login')}
          />
        );
      case 'resetPassword':
        return (
          <ResetPasswordScreen
            onResetPassword={handleResetPassword}
            onGoToLogin={() => setAuthRoute('login')}
          />
        );
      case 'login':
      default:
        return (
          <LoginScreen
            onSignIn={handleSignIn}
            onNavigateToSignup={() => setAuthRoute('signup')}
            onNavigateToForgotPassword={(email) => {
              if (email) setRecoveryEmail(email);
              setAuthRoute('forgotPassword');
            }}
          />
        );
    }
  };

  const renderRoleContent = () => {
    if (effectiveRole === 'owner') {
      switch (activeRoute) {
        case 'owner_create_hotel':
          return (
            <OwnerCreateHotelScreen
              editingHotel={editingHotel}
              onCreateHotel={handleCreateHotel}
              onUpdateHotel={handleUpdateHotel}
              onCancel={() => {
                setEditingHotel(null);
                setActiveRoute(previousRoute);
              }}
            />
          );
        case 'owner_hotel_dashboard':
          return selectedHotel ? (
            <OwnerHotelDetailScreen
              hotel={selectedHotel}
              onBack={() => setActiveRoute(previousRoute)}
            />
          ) : (
            <OwnerDashboardScreen
              hotels={hotels}
              loading={hotelsLoading}
              refreshing={hotelsRefreshing}
              deletingId={deletingHotelId}
              error={hotelsError}
              onRefresh={() => void fetchOwnerHotels(true)}
              onViewHotelDashboard={(h) => openHotelDashboard(h, 'owner_dashboard')}
              onEditHotel={(h) => openEditHotel(h, 'owner_dashboard')}
              onDeleteHotel={(id) => void handleDeleteHotel(id)}
              onCreateHotel={() => openCreateHotel('owner_dashboard')}
            />
          );
        case 'owner_hotels':
          return (
            <OwnerHotelsScreen
              hotels={hotels}
              loading={hotelsLoading}
              refreshing={hotelsRefreshing}
              deletingId={deletingHotelId}
              onRefresh={() => void fetchOwnerHotels(true)}
              onCreateHotelPress={() => openCreateHotel('owner_hotels')}
              onViewDashboard={(h) => openHotelDashboard(h, 'owner_hotels')}
              onDeleteHotel={(id) => void handleDeleteHotel(id)}
            />
          );
        case 'owner_billing':
          return <OwnerBillingScreen />;
        case 'owner_profile':
          return <OwnerProfileScreen />;
        case 'owner_settings':
          return <OwnerSettingsScreen onSignOut={handleSignOut} />;
        case 'owner_dashboard':
        default:
          return (
            <OwnerDashboardScreen
              hotels={hotels}
              loading={hotelsLoading}
              refreshing={hotelsRefreshing}
              deletingId={deletingHotelId}
              error={hotelsError}
              onRefresh={() => void fetchOwnerHotels(true)}
              onViewHotelDashboard={(h) => openHotelDashboard(h, 'owner_dashboard')}
              onEditHotel={(h) => openEditHotel(h, 'owner_dashboard')}
              onDeleteHotel={(id) => void handleDeleteHotel(id)}
              onCreateHotel={() => openCreateHotel('owner_dashboard')}
            />
          );
      }
    }

    if (effectiveRole === 'manager') {
      const managerHotelId = selectedHotel?.id || user?.hotelId || '';
      switch (activeRoute) {
        case 'manager_categories':
          return (
            <ManagerCategoriesScreen
              hotelId={managerHotelId}
              onSwitchToMenu={() => setActiveRoute('manager_menu')}
            />
          );
        case 'manager_menu':
          return (
            <ManagerMenuScreen
              hotelId={managerHotelId}
              onSwitchToCategories={() => setActiveRoute('manager_categories')}
            />
          );
        case 'manager_create_bill':
          return (
            <ManagerCreateBillScreen
              hotelId={managerHotelId}
              totalTables={selectedHotel?.totalTables || 0}
              totalRooms={selectedHotel?.totalRooms || 0}
              onCreateBill={handleCreateBill}
              onCancel={() => setActiveRoute('manager_bills')}
            />
          );
        case 'manager_bill_detail':
          return selectedBill ? (
            <ManagerBillDetailScreen
              bill={selectedBill}
              onBack={() => setActiveRoute('manager_bills')}
              onMarkPaid={(id) => void handleMarkBillPaid(id)}
            />
          ) : (
            <ManagerBillsScreen
              onCreateBillPress={() => setActiveRoute('manager_create_bill')}
              onSelectBill={(bill) => {
                setSelectedBill(bill);
                setActiveRoute('manager_bill_detail');
              }}
            />
          );
        case 'manager_bills':
          return (
            <ManagerBillsScreen
              onCreateBillPress={() => setActiveRoute('manager_create_bill')}
              onSelectBill={(bill) => {
                setSelectedBill(bill);
                setActiveRoute('manager_bill_detail');
              }}
            />
          );
        case 'manager_qr':
          return (
            <ManagerQrCodesScreen
              hotelSlug={selectedHotel?.slug || user?.hotelSlug || 'hotel'}
              hotelName={selectedHotel?.name || user?.property || 'Hotel'}
              totalTables={selectedHotel?.totalTables || 0}
              totalRooms={selectedHotel?.totalRooms || 0}
            />
          );
        case 'manager_staff':
          return <ManagerStaffScreen hotelId={managerHotelId} />;
        case 'manager_attendance':
          return <ManagerAttendanceScreen hotelId={managerHotelId} />;
        case 'manager_profile':
          return <OwnerProfileScreen />;
        case 'manager_settings':
          return <OwnerSettingsScreen hotelId={managerHotelId} onSignOut={handleSignOut} />;
        case 'manager_dashboard':
        default:
          return (
            <ManagerDashboardScreen
              hotelId={managerHotelId}
              hotelName={selectedHotel?.name || 'Hotel Workspace'}
              totalTables={selectedHotel?.totalTables || 0}
              totalRooms={selectedHotel?.totalRooms || 0}
              onNavigate={setActiveRoute}
            />
          );
      }
    }

    if (effectiveRole === 'waiter') {
      const waiterHotelId = selectedHotel?.id || user?.hotelId || '';
      const waiterHotelSlug = selectedHotel?.slug || user?.hotelSlug || '';
      const waiterHotelName = selectedHotel?.name || user?.property || 'Floor Service';
      const waiterTotalTables = selectedHotel?.totalTables || 0;

      switch (activeRoute) {
        case 'waiter_tables':
          return (
            <WaiterLiveTablesScreen
              hotelId={waiterHotelId}
              totalTables={waiterTotalTables}
              onTakeOrder={(tableCode) => {
                setSelectedWaiterTable(tableCode);
                setActiveRoute('waiter_take_order');
              }}
            />
          );
        case 'waiter_take_order':
          return (
            <WaiterTakeOrderScreen
              hotelId={waiterHotelId}
              hotelSlug={waiterHotelSlug}
              tableCode={selectedWaiterTable}
              onBack={() => setActiveRoute('waiter_tables')}
              onOrderPlaced={() => setActiveRoute('waiter_orders')}
            />
          );
        case 'waiter_orders':
          return <WaiterLiveOrdersScreen />;
        case 'waiter_calls':
          return <WaiterCallsScreen />;
        case 'waiter_profile':
          return <OwnerProfileScreen />;
        case 'waiter_settings':
          return <OwnerSettingsScreen hotelId={waiterHotelId} onSignOut={handleSignOut} />;
        case 'waiter_dashboard':
        default:
          return (
            <WaiterDashboardScreen
              hotelName={waiterHotelName}
              totalTables={waiterTotalTables}
              onNavigate={setActiveRoute}
            />
          );
      }
    }

    if (effectiveRole === 'chef') {
      const chefHotelId = selectedHotel?.id || user?.hotelId || '';
      const chefHotelSlug = selectedHotel?.slug || user?.hotelSlug || '';
      const chefHotelName = selectedHotel?.name || user?.property || 'Kitchen Workspace';

      switch (activeRoute) {
        case 'chef_orders':
          return (
            <ChefOrdersScreen
              hotelId={chefHotelId}
              hotelSlug={chefHotelSlug}
            />
          );
        case 'chef_menu':
          return (
            <ManagerMenuScreen
              hotelId={chefHotelId}
              onSwitchToCategories={() => setActiveRoute('chef_categories')}
            />
          );
        case 'chef_categories':
          return (
            <ManagerCategoriesScreen
              hotelId={chefHotelId}
              onSwitchToMenu={() => setActiveRoute('chef_menu')}
            />
          );
        case 'chef_profile':
          return <OwnerProfileScreen />;
        case 'chef_settings':
          return <OwnerSettingsScreen hotelId={chefHotelId} onSignOut={handleSignOut} />;
        case 'chef_dashboard':
        default:
          return (
            <ChefDashboardScreen
              hotelId={chefHotelId}
              hotelSlug={chefHotelSlug}
              hotelName={chefHotelName}
              onNavigate={setActiveRoute}
            />
          );
      }
    }

    if (effectiveRole === 'billing') {
      const billingHotelId = selectedHotel?.id || user?.hotelId || '';
      const billingHotelSlug = selectedHotel?.slug || user?.hotelSlug || '';
      const billingHotelName = selectedHotel?.name || user?.property || 'Billing Desk';

      switch (activeRoute) {
        case 'billing_sessions':
          return (
            <BillingSessionsScreen
              hotelId={billingHotelId}
              hotelSlug={billingHotelSlug}
              hotelName={billingHotelName}
              hotelAddress={selectedHotel?.fullAddress}
              gstNo={selectedHotel?.gstNo}
            />
          );
        case 'billing_all_bills':
          return (
            <ManagerBillsScreen
              onCreateBillPress={() => setActiveRoute('billing_create_bill')}
              onSelectBill={(bill) => {
                setSelectedBill(bill);
                setActiveRoute('billing_bill_detail');
              }}
            />
          );
        case 'billing_create_bill':
          return (
            <ManagerCreateBillScreen
              hotelId={billingHotelId}
              totalTables={selectedHotel?.totalTables || 0}
              totalRooms={selectedHotel?.totalRooms || 0}
              onCreateBill={(newBill) => {
                setSelectedBill(newBill);
                setActiveRoute('billing_bill_detail');
              }}
              onCancel={() => setActiveRoute('billing_all_bills')}
            />
          );
        case 'billing_bill_detail':
          return selectedBill ? (
            <ManagerBillDetailScreen
              bill={selectedBill}
              onBack={() => setActiveRoute('billing_all_bills')}
              onMarkPaid={(id) => void handleMarkBillPaid(id)}
            />
          ) : (
            <ManagerBillsScreen
              onCreateBillPress={() => setActiveRoute('billing_create_bill')}
              onSelectBill={(bill) => {
                setSelectedBill(bill);
                setActiveRoute('billing_bill_detail');
              }}
            />
          );
        case 'billing_records':
          return (
            <BillingRecordsScreen
              hotelId={billingHotelId}
              hotelSlug={billingHotelSlug}
              hotelName={billingHotelName}
              hotelAddress={selectedHotel?.fullAddress}
              gstNo={selectedHotel?.gstNo}
            />
          );
        case 'billing_profile':
          return <OwnerProfileScreen />;
        case 'billing_settings':
          return <OwnerSettingsScreen hotelId={billingHotelId} onSignOut={handleSignOut} />;
        case 'billing_dashboard':
        default:
          return (
            <BillingDashboardScreen
              hotelId={billingHotelId}
              hotelSlug={billingHotelSlug}
              hotelName={billingHotelName}
              onNavigate={setActiveRoute}
            />
          );
      }
    }

    if (effectiveRole === 'receptionist') {
      const recHotelId = selectedHotel?.id || user?.hotelId || '';
      const recHotelSlug = selectedHotel?.slug || user?.hotelSlug || '';
      const recHotelName = selectedHotel?.name || user?.property || 'Front Desk';

      switch (activeRoute) {
        case 'receptionist_sessions':
          return (
            <ReceptionistSessionsScreen
              hotelId={recHotelId}
              hotelSlug={recHotelSlug}
            />
          );
        case 'receptionist_billing':
          return (
            <BillingSessionsScreen
              hotelId={recHotelId}
              hotelSlug={recHotelSlug}
              readOnly
            />
          );
        case 'receptionist_profile':
          return <OwnerProfileScreen />;
        case 'receptionist_settings':
          return <OwnerSettingsScreen hotelId={recHotelId} onSignOut={handleSignOut} />;
        case 'receptionist_dashboard':
        default:
          return (
            <ReceptionistDashboardScreen
              hotelId={recHotelId}
              hotelSlug={recHotelSlug}
              hotelName={recHotelName}
              totalTables={selectedHotel?.totalTables || 0}
              totalRooms={selectedHotel?.totalRooms || 0}
              onNavigate={setActiveRoute}
            />
          );
      }
    }

    const activeItem = ROLE_CONFIGS[role].navItems.find((i) => i.key === activeRoute);
    return (
      <RolePlaceholderScreen
        role={role}
        routeLabel={activeItem?.label || 'Overview'}
        onSignOut={handleSignOut}
      />
    );
  };

  const roleConfig = ROLE_CONFIGS[effectiveRole];
  const currentNav = roleConfig.navItems.find((i) => i.key === activeRoute);
  const pageTitle =
    activeRoute === 'owner_create_hotel'
      ? editingHotel
        ? 'Edit Hotel'
        : 'Create Hotel'
      : activeRoute === 'manager_create_bill' || activeRoute === 'billing_create_bill'
      ? 'Create Bill'
      : activeRoute === 'manager_bill_detail' || activeRoute === 'billing_bill_detail'
      ? selectedBill?.id || 'Bill Details'
      : activeRoute === 'billing_all_bills'
      ? 'All Bills'
      : activeRoute === 'waiter_take_order'
      ? `Order · Table ${selectedWaiterTable}`
      : currentNav?.label || roleConfig.label;

  const pageSubtitle =
    role === 'owner' && isInHotelDashboard && selectedHotel
      ? selectedHotel.name
      : roleConfig.subtitle;

  return (
    <>
      {isAuthenticated ? (
        <RoleSidebarShell
          role={effectiveRole}
          activeRoute={activeRoute}
          pageTitle={pageTitle}
          pageSubtitle={pageSubtitle}
          userName={user?.name || 'Socialdine User'}
          userEmail={user?.email || ''}
          onSelectRoute={setActiveRoute}
          onBackToOwnerDashboard={
            role === 'owner' && isInHotelDashboard ? handleBackToOwnerDashboard : undefined
          }
          onSignOut={handleSignOut}
        >
          <ScreenTransition routeKey={`${effectiveRole}:${activeRoute}`}>
            {renderRoleContent()}
          </ScreenTransition>
        </RoleSidebarShell>
      ) : (
        <ScreenTransition routeKey={`auth:${authRoute}`}>
          {renderAuth()}
        </ScreenTransition>
      )}
      <MaintenanceWarningModal
        visible={warning.visible}
        title={warning.title}
        message={warning.message}
        scheduledAt={warning.scheduledAt}
        estimatedBackAt={warning.estimatedBackAt}
        onClose={dismissWarning}
      />
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <SystemStatusProvider>
          <AuthProvider>
            <AppDataProvider>
              <RealtimeProvider>
                <AppContent />
                <StatusBar style="dark" />
              </RealtimeProvider>
            </AppDataProvider>
          </AuthProvider>
        </SystemStatusProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
