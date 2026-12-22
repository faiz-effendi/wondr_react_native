import { LoginScreen, SignInScreen } from '@/features/auth';
import { useNavigationSession } from '../NavigationSession';
import { backFrom, navigationRef, returnToSupport } from '../navigationRef';

export function LoginRoute() {
  return (
    <LoginScreen
      onOpenSignIn={() => navigationRef.navigate('signIn')}
      onHelp={() => navigationRef.navigate('support')}
    />
  );
}

export function SignInRoute() {
  const { auth, authState, completeSignIn } = useNavigationSession();
  return (
    <SignInScreen
      canEnableBiometrics={authState.canEnableBiometrics}
      biometricsEnabled={authState.biometricsEnabled}
      onSignIn={auth.signIn}
      onBiometricSignIn={auth.signInWithBiometrics}
      onEnableBiometrics={auth.enableBiometrics}
      onDone={completeSignIn}
      onBack={() => backFrom('signIn')}
      // Bantuan replaces the form, so back from Bantuan goes to the welcome screen.
      onHelp={returnToSupport}
    />
  );
}
