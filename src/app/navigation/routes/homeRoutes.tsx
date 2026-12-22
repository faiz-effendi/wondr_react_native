import { useIsFocused } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuthStore } from '@/features/auth';
import { AccountDetailScreen, HomeScreen, PortfolioScreen, PromoDetailScreen } from '@/features/home';
import { useNavigationSession } from '../NavigationSession';
import SessionOnly from '../SessionOnly';
import { backFrom, navigationRef } from '../navigationRef';
import type { RootStackParamList } from '../routes';

export function HomeRoute() {
  const { resetToWelcome, exitApp, logOut } = useNavigationSession();
  const biometricsEnabled = useAuthStore(state => state.biometricsEnabled);
  const focused = useIsFocused();
  return (
    <SessionOnly onSignedOut={resetToWelcome}>
      <HomeScreen
        onOpenHelp={() => navigationRef.navigate('support')}
        onLogout={logOut}
        onExit={exitApp}
        biometricsEnabled={biometricsEnabled}
        backEnabled={focused}
        onOpenAccount={accountId => navigationRef.navigate('accountDetail', { accountId })}
        onOpenPortfolio={() => navigationRef.navigate('portfolio')}
        onOpenPromo={promoId => navigationRef.navigate('promoDetail', { promoId })}
        onOpenBranches={() => navigationRef.navigate('nearestBranch')}
      />
    </SessionOnly>
  );
}

export function AccountDetailRoute({ route }: NativeStackScreenProps<RootStackParamList, 'accountDetail'>) {
  const { resetToWelcome } = useNavigationSession();
  return (
    <SessionOnly onSignedOut={resetToWelcome}>
      <AccountDetailScreen accountId={route.params.accountId} onBack={() => backFrom('accountDetail')} />
    </SessionOnly>
  );
}

export function PortfolioRoute() {
  const { resetToWelcome } = useNavigationSession();
  return (
    <SessionOnly onSignedOut={resetToWelcome}>
      <PortfolioScreen onBack={() => backFrom('portfolio')} />
    </SessionOnly>
  );
}

export function PromoDetailRoute({ route }: NativeStackScreenProps<RootStackParamList, 'promoDetail'>) {
  const { resetToWelcome } = useNavigationSession();
  return (
    <SessionOnly onSignedOut={resetToWelcome}>
      <PromoDetailScreen promoId={route.params.promoId} onBack={() => backFrom('promoDetail')} />
    </SessionOnly>
  );
}
