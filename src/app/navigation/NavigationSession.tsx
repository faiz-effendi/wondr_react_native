import type { ReactNode } from 'react';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Alert, AppState } from 'react-native';
import { CustomerAuth } from '@/features/auth';
import { useCall } from '@/features/call';
import type { CardStatus } from '@/shared/types';
import { currentRoute, resetTo } from './navigationRef';

interface NavigationSession {
  auth: CustomerAuth;
  authState: ReturnType<CustomerAuth['getSnapshot']>;
  /** Simulated card status. Kept between visits to Card Settings, cleared when the session ends. */
  cardStatus: CardStatus;
  setCardStatus: (status: CardStatus) => void;
  /** Ends the call state and shows the welcome screen with an empty history. */
  resetToWelcome: () => void;
  /** The session ended while reading reports: close it and open the sign-in form. */
  requestReportSignIn: () => void;
  completeSignIn: () => void;
  exitApp: () => void;
  logOut: () => void;
}

const NavigationSessionContext = createContext<NavigationSession | null>(null);

/** The customer session and the flows that end or start it, shared by the routes. */
export function NavigationSessionProvider({ children }: { children: ReactNode }) {
  const [auth] = useState(() => new CustomerAuth());
  const authState = useSyncExternalStore(auth.subscribe, auth.getSnapshot);
  const [cardStatus, setCardStatus] = useState<CardStatus>('active');
  const loggingOut = useRef(false);
  const { reset: resetCall } = useCall();

  useEffect(() => {
    void auth.initialize();
    // Revocations that failed offline are retried while the app runs, and again whenever it comes back to the front.
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') auth.retryRevocations();
    });
    return () => subscription.remove();
  }, [auth]);

  const resetToWelcome = useCallback(() => {
    resetCall();
    setCardStatus('active');
    resetTo('login');
  }, [resetCall]);

  const requestReportSignIn = useCallback(() => {
    // The report screen and its session guard can both report the same expired session: open the form once.
    if (currentRoute() !== 'signIn') {
      resetCall();
      setCardStatus('active');
      resetTo('login', 'signIn');
    }
    if (auth.getSnapshot().signedIn) auth.lock();
  }, [auth, resetCall]);

  const completeSignIn = useCallback(() => {
    if (!auth.getSnapshot().signedIn) return;
    resetCall();
    resetTo('home');
  }, [auth, resetCall]);

  // Leave the signed-in screens before the session closes, so their guards (SessionOnly) have nothing to do.
  const exitApp = useCallback(() => {
    resetToWelcome();
    auth.lock();
  }, [auth, resetToWelcome]);

  const logOut = useCallback(() => {
    if (loggingOut.current) return;
    loggingOut.current = true;
    resetToWelcome();
    auth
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
  }, [auth, resetToWelcome]);

  const value = useMemo(
    () => ({ auth, authState, cardStatus, setCardStatus, resetToWelcome, requestReportSignIn, completeSignIn, exitApp, logOut }),
    [auth, authState, cardStatus, resetToWelcome, requestReportSignIn, completeSignIn, exitApp, logOut],
  );
  return <NavigationSessionContext.Provider value={value}>{children}</NavigationSessionContext.Provider>;
}

export function useNavigationSession(): NavigationSession {
  const session = useContext(NavigationSessionContext);
  if (!session) throw new Error('useNavigationSession must be used inside <NavigationSessionProvider>');
  return session;
}
