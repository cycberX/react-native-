import React, { useState } from 'react';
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
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { RoleSidebarShell } from './src/components/RoleSidebarShell';
import { ROLE_CONFIGS, UserRole } from './src/config/roleNavigation';
import { ForgotPasswordScreen } from './src/screens/auth/ForgotPasswordScreen';
import { LoginScreen } from './src/screens/auth/LoginScreen';
import { OtpVerificationScreen } from './src/screens/auth/OtpVerificationScreen';
import { ResetPasswordScreen } from './src/screens/auth/ResetPasswordScreen';
import { SignupScreen } from './src/screens/auth/SignupScreen';
import { OwnerBillingScreen } from './src/screens/owner/OwnerBillingScreen';
import { OwnerDashboardScreen } from './src/screens/owner/OwnerDashboardScreen';
import { OwnerGuestSessionsScreen } from './src/screens/owner/OwnerGuestSessionsScreen';
import { OwnerHotelsScreen } from './src/screens/owner/OwnerHotelsScreen';
import { OwnerMenuScreen } from './src/screens/owner/OwnerMenuScreen';
import { OwnerProfileScreen } from './src/screens/owner/OwnerProfileScreen';
import { OwnerSettingsScreen } from './src/screens/owner/OwnerSettingsScreen';
import { OwnerStaffScreen } from './src/screens/owner/OwnerStaffScreen';
import { RolePlaceholderScreen } from './src/screens/shared/RolePlaceholderScreen';
import { colors } from './src/theme/tokens';

type AuthRoute = 'login' | 'signup' | 'forgotPassword' | 'verifyOtp' | 'resetPassword';

const queryClient = new QueryClient();

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authRoute, setAuthRoute] = useState<AuthRoute>('login');
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [userEmail, setUserEmail] = useState('owner@hotelgroup.com');

  const [role, setRole] = useState<UserRole>('owner');
  const [activeRoute, setActiveRoute] = useState<string>(ROLE_CONFIGS.owner.defaultRoute);

  const [fontsLoaded] = useFonts({
    Alata_400Regular,
    InstrumentSans_400Regular,
    InstrumentSans_500Medium,
    InstrumentSans_600SemiBold,
    InstrumentSans_700Bold,
    SplineSansMono_400Regular,
    SplineSansMono_500Medium,
  });

  if (!fontsLoaded) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="small" color={colors.primary} />
        <StatusBar style="dark" />
      </View>
    );
  }

  const handleSignIn = async ({ email }: { email: string }) => {
    setUserEmail(email);
    setRole('owner');
    setActiveRoute(ROLE_CONFIGS.owner.defaultRoute);
    setIsAuthenticated(true);
  };

  const handleSignOut = () => {
    setIsAuthenticated(false);
    setAuthRoute('login');
  };

  const handleSwitchRole = (nextRole: UserRole) => {
    setRole(nextRole);
    setActiveRoute(ROLE_CONFIGS[nextRole].defaultRoute);
  };

  const renderAuth = () => {
    switch (authRoute) {
      case 'signup':
        return <SignupScreen onNavigateToLogin={() => setAuthRoute('login')} />;
      case 'forgotPassword':
        return (
          <ForgotPasswordScreen
            initialEmail={recoveryEmail}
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
            onContinueToReset={() => setAuthRoute('resetPassword')}
            onBackToForgot={() => setAuthRoute('forgotPassword')}
            onBackToLogin={() => setAuthRoute('login')}
          />
        );
      case 'resetPassword':
        return <ResetPasswordScreen onGoToLogin={() => setAuthRoute('login')} />;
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
    if (role === 'owner') {
      switch (activeRoute) {
        case 'owner_hotels':
          return <OwnerHotelsScreen />;
        case 'owner_staff':
          return <OwnerStaffScreen />;
        case 'owner_menu':
          return <OwnerMenuScreen />;
        case 'owner_sessions':
          return <OwnerGuestSessionsScreen />;
        case 'owner_billing':
          return <OwnerBillingScreen />;
        case 'owner_profile':
          return <OwnerProfileScreen />;
        case 'owner_settings':
          return <OwnerSettingsScreen onSignOut={handleSignOut} />;
        case 'owner_dashboard':
        default:
          return <OwnerDashboardScreen onNavigate={setActiveRoute} />;
      }
    }

    const activeItem = ROLE_CONFIGS[role].navItems.find((i) => i.key === activeRoute);
    return (
      <RolePlaceholderScreen
        role={role}
        routeLabel={activeItem?.label || 'Overview'}
        onSwitchToOwner={() => handleSwitchRole('owner')}
      />
    );
  };

  const roleConfig = ROLE_CONFIGS[role];
  const currentNav = roleConfig.navItems.find((i) => i.key === activeRoute);

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        {isAuthenticated ? (
          <RoleSidebarShell
            role={role}
            activeRoute={activeRoute}
            pageTitle={currentNav?.label || roleConfig.label}
            pageSubtitle={roleConfig.subtitle}
            userEmail={userEmail}
            onSelectRoute={setActiveRoute}
            onSwitchRole={handleSwitchRole}
            onSignOut={handleSignOut}
          >
            {renderRoleContent()}
          </RoleSidebarShell>
        ) : (
          renderAuth()
        )}
        <StatusBar style="dark" />
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
