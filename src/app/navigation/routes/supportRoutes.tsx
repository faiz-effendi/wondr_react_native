import { useIsFocused, useNavigationState } from '@react-navigation/native';
import { customerAuth, useAuthStore } from '@/features/auth';
import type { CallReason } from '@/features/call';
import { SupportScreen } from '@/features/support';
import useAndroidBack from '@/shared/hooks/useAndroidBack';
import type { CardIntent } from '@/shared/types';
import { useNavigationSession } from '../NavigationSession';
import { backFrom, navigationRef } from '../navigationRef';
import type { RootStackParamList } from '../routes';

export function SupportRoute() {
  const { resetToWelcome, requestReportSignIn } = useNavigationSession();
  const signedIn = useAuthStore(state => state.signedIn);
  const biometricsEnabled = useAuthStore(state => state.biometricsEnabled);
  const focused = useIsFocused();
  const openedFromHome = useNavigationState<RootStackParamList, boolean>(state =>
    state.routes.some(route => route.name === 'home'),
  );

  function leave() {
    if (openedFromHome && !useAuthStore.getState().getAuth().signedIn) resetToWelcome();
    else backFrom('support');
  }

  function openReports() {
    // The session can end between the last render and the tap: `signedIn` then still says true.
    if (useAuthStore.getState().getAuth().signedIn) navigationRef.navigate('reportHistory');
    else if (signedIn) requestReportSignIn();
    else navigationRef.navigate('reportLookup');
  }

  function openCardSettings(intent: CardIntent) {
    if (useAuthStore.getState().getAuth().signedIn) navigationRef.navigate('cardSettings', { intent });
    else navigationRef.navigate('signIn');
  }

  function openCall(reason?: CallReason) {
    navigationRef.navigate('callReason', { origin: useAuthStore.getState().getAuth().signedIn ? 'customer' : 'guest', reason });
  }

  useAndroidBack(leave, focused);

  return (
    <SupportScreen
      focused={focused}
      signedIn={signedIn}
      biometricsEnabled={biometricsEnabled}
      onBiometricSignIn={customerAuth.signInWithBiometrics}
      onSignInRequired={() => navigationRef.navigate('signIn')}
      backLabel={openedFromHome && signedIn ? 'Kembali ke beranda' : 'Kembali ke login'}
      onBack={leave}
      onOpenCall={() => openCall()}
      onOpenTransactionCall={() => openCall('FAILED_TRANSACTION')}
      onOpenReports={openReports}
      onOpenCardSettings={openCardSettings}
    />
  );
}
