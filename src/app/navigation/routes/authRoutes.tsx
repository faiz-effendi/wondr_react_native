import { customerAuth, LoginScreen, SignInScreen, useAuthStore } from '@/features/auth';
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
  const { completeSignIn } = useNavigationSession();
  const canEnableBiometrics = useAuthStore(state => state.canEnableBiometrics);
  const biometricsEnabled = useAuthStore(state => state.biometricsEnabled);
  return (
    <SignInScreen
      canEnableBiometrics={canEnableBiometrics}
      biometricsEnabled={biometricsEnabled}
      onSignIn={customerAuth.signIn}
      onBiometricSignIn={customerAuth.signInWithBiometrics}
      onEnableBiometrics={customerAuth.enableBiometrics}
      onDone={completeSignIn}
      onBack={() => backFrom('signIn')}
      // Bantuan replaces the form, so back from Bantuan goes to the welcome screen.
      onHelp={returnToSupport}
    />
  );
}
