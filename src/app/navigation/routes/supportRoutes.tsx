import { useIsFocused, useNavigationState } from '@react-navigation/native';
import { SupportScreen } from '@/features/support';
import useAndroidBack from '@/shared/hooks/useAndroidBack';
import type { CardIntent } from '@/shared/types';
import { useNavigationSession } from '../NavigationSession';
import { backFrom, navigationRef } from '../navigationRef';
import type { RootStackParamList } from '../routes';

export function SupportRoute() {
  const { auth, authState, resetToWelcome, requestReportSignIn } = useNavigationSession();
  const focused = useIsFocused();
  const openedFromHome = useNavigationState<RootStackParamList, boolean>(state =>
    state.routes.some(route => route.name === 'home'),
  );

  function leave() {
    if (openedFromHome && !auth.getSnapshot().signedIn) resetToWelcome();
    else backFrom('support');
  }

  function openReports() {
    if (auth.getSnapshot().signedIn) navigationRef.navigate('reportHistory');
    else if (authState.signedIn) requestReportSignIn();
    else navigationRef.navigate('reportLookup');
  }

  function openCardSettings(intent: CardIntent) {
    if (auth.getSnapshot().signedIn) navigationRef.navigate('cardSettings', { intent });
    else navigationRef.navigate('signIn');
  }

  useAndroidBack(leave, focused);

  return (
    <SupportScreen
      focused={focused}
      signedIn={authState.signedIn}
      biometricsEnabled={authState.biometricsEnabled}
      onBiometricSignIn={auth.signInWithBiometrics}
      onSignInRequired={() => navigationRef.navigate('signIn')}
      backLabel={openedFromHome && authState.signedIn ? 'Kembali ke beranda' : 'Kembali ke login'}
      onBack={leave}
      onOpenCall={() =>
        navigationRef.navigate('callReason', { origin: auth.getSnapshot().signedIn ? 'customer' : 'guest' })
      }
      onOpenReports={openReports}
      onOpenCardSettings={openCardSettings}
    />
  );
}
