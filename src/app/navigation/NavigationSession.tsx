import type { ReactNode } from 'react';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef } from 'react';
import { Alert, AppState } from 'react-native';
import { customerAuth, useAuthStore } from '@/features/auth';
import { useCall } from '@/features/call';
import { useCardStore } from '@/features/card';
import { currentRoute, resetTo } from './navigationRef';

interface NavigationSession {
  /** Ends the call state and shows the welcome screen with an empty history. */
  resetToWelcome: () => void;
  /** The session ended while reading reports: close it and open the sign-in form. */
  requestReportSignIn: () => void;
  completeSignIn: () => void;
  exitApp: () => void;
  logOut: () => void;
}

// The card belongs to one customer: it is reset with the session, however the session ends.
useAuthStore.subscribe((state, previous) => {
  if (previous.signedIn && !state.signedIn) useCardStore.getState().resetCard();
});

const NavigationSessionContext = createContext<NavigationSession | null>(null);

/** The flows that start or end the customer session, shared by the routes. Read the session itself from useAuthStore. */
export function NavigationSessionProvider({ children }: { children: ReactNode }) {
  const loggingOut = useRef(false);
  const { reset: resetCall } = useCall();

  useEffect(() => {
    void customerAuth.initialize();
    // Revocations that failed offline are retried while the app runs, and again whenever it comes back to the front.
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') customerAuth.retryRevocations();
    });
    return () => subscription.remove();
  }, []);

  const resetToWelcome = useCallback(() => {
    resetCall();
    resetTo('login');
  }, [resetCall]);

  const requestReportSignIn = useCallback(() => {
    // The report screen and its session guard can both report the same expired session: open the form once.
    if (currentRoute() !== 'signIn') {
      resetCall();
      resetTo('login', 'signIn');
    }
    if (useAuthStore.getState().getAuth().signedIn) customerAuth.lock();
  }, [resetCall]);

  const completeSignIn = useCallback(() => {
    if (!useAuthStore.getState().getAuth().signedIn) return;
    resetCall();
    resetTo('home');
  }, [resetCall]);

  // Leave the signed-in screens before the session closes, so their guards (SessionOnly) have nothing to do.
  const exitApp = useCallback(() => {
    resetToWelcome();
    customerAuth.lock();
  }, [resetToWelcome]);

  const logOut = useCallback(() => {
    if (loggingOut.current) return;
    loggingOut.current = true;
    resetToWelcome();
    customerAuth
      .signOut()
      .catch(() => {
        Alert.alert(
          'Biometrik belum terhapus dari perangkat',
          'Login biometrik sudah dinonaktifkan. Data sisanya dibersihkan otomatis saat aplikasi dibuka lagi.',
        );
      })
      .finally(() => {
        loggingOut.current = false;
      });
  }, [resetToWelcome]);

  const value = useMemo(
    () => ({ resetToWelcome, requestReportSignIn, completeSignIn, exitApp, logOut }),
    [resetToWelcome, requestReportSignIn, completeSignIn, exitApp, logOut],
  );
  return <NavigationSessionContext.Provider value={value}>{children}</NavigationSessionContext.Provider>;
}

export function useNavigationSession(): NavigationSession {
  const session = useContext(NavigationSessionContext);
  if (!session) throw new Error('useNavigationSession must be used inside <NavigationSessionProvider>');
  return session;
}
