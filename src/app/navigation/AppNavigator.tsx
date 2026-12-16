import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Alert, AppState, BackHandler, Platform, StyleSheet, View } from 'react-native';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { colors } from '@/shared/theme/colors';
import { fontAssets } from '@/shared/theme/fonts';
import { screens } from './screens';
import { CallReasonScreen, CallScreen, CallWaitingScreen, useCall } from '@/features/call';
import type { CallReason } from '@/features/call';
import { AccountDetailScreen, HomeScreen, PortfolioScreen, PromoDetailScreen } from '@/features/home';
import { CustomerAuth, LoginScreen, SignInScreen } from '@/features/auth';
import { SplashScreen } from '@/features/splash';
import { SupportScreen } from '@/features/support';
import { ReportLookupScreen } from '@/features/report';
import { CardSettingsScreen } from '@/features/card';
import type { CardIntent, CardStatus } from '@/shared/types';
import type { ScreenName } from './screens';

// signIn handles its own Android back (it also covers the biometrics step), and Home asks to log out (HomeScreen).
const backHandledScreens: ScreenName[] = [
  screens.accountDetail, screens.portfolio, screens.promoDetail, screens.support,
  screens.callReason, screens.callWaiting, screens.call, screens.cardSettings,
];
// Screens drawn over the dashboard, which stays mounted underneath so its scroll positions survive.
const homeOverlays: ScreenName[] = [screens.accountDetail, screens.portfolio, screens.promoDetail];
const styles = StyleSheet.create({
  fill: { flex: 1 },
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: colors.white },
});
type CallOrigin = 'customer' | 'guest';
/** Where the sign-in form returns to with its back button. */
type SignInOrigin = 'login' | 'support';

export default function AppNavigator() {
  const [screen, setScreen] = useState<ScreenName>(screens.splash);
  const [cardStatus, setCardStatus] = useState<CardStatus>('active');
  const [cardIntent, setCardIntent] = useState<CardIntent | null>(null);
  const [callOrigin, setCallOrigin] = useState<CallOrigin>('guest');
  const [accountId, setAccountId] = useState('');
  const [promoId, setPromoId] = useState('');
  const [auth] = useState(() => new CustomerAuth());
  const loggingOut = useRef(false);
  const [signInOrigin, setSignInOrigin] = useState<SignInOrigin>('login');
  const authState = useSyncExternalStore(auth.subscribe, auth.getSnapshot);
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const { state: callState, startGuestCall, startCustomerCall, cancel, hangUp, reset } = useCall();
  const callStatus = callState.call?.status;
  const callFinished = callState.phase === 'ended' || callState.phase === 'idle';
  const returnPlace = callOrigin === 'customer' ? 'Beranda' : 'Bantuan';
  const needsSignIn = callOrigin === 'customer' && !authState.signedIn;
  const exitLabel = needsSignIn ? 'Masuk kembali' : `Kembali ke ${returnPlace}`;

  useEffect(() => {
    void auth.initialize();
    // Revocations that failed offline are retried while the app runs, and again whenever it comes back to the front.
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') auth.retryRevocations();
    });
    return () => subscription.remove();
  }, [auth]);

  useEffect(() => {
    if (!fontsLoaded && !fontError) return;

    const timer = setTimeout(() => setScreen(screens.login), 1300);
    return () => clearTimeout(timer);
  }, [fontsLoaded, fontError]);

  useEffect(() => {
    if (screen === screens.callWaiting && (callStatus === 'ONGOING' || callState.answeredLocalAt !== null)) {
      setScreen(screens.call);
    }
  }, [screen, callStatus, callState.answeredLocalAt]);

  const leaveCall = useCallback(() => {
    reset();
    setScreen(callOrigin === 'guest' ? screens.support : auth.getSnapshot().signedIn ? screens.home : screens.login);
  }, [auth, callOrigin, reset]);

  const leaveCardSettings = useCallback(() => {
    setScreen(auth.getSnapshot().signedIn ? screens.home : screens.support);
  }, [auth]);

  function openCall(origin: CallOrigin) {
    setCallOrigin(origin);
    setScreen(screens.callReason);
  }

  function startCall(reason: CallReason) {
    if (callOrigin === 'customer') void startCustomerCall(reason, auth.getAccessToken);
    else void startGuestCall(reason);
    setScreen(screens.callWaiting);
  }

  function openSignIn(origin: SignInOrigin) {
    setSignInOrigin(origin);
    setScreen(screens.signIn);
  }

  function completeSignIn() {
    if (!auth.getSnapshot().signedIn) return;
    reset();
    setScreen(screens.home);
  }

  /**
   * Log out (after the 03h confirmation): the session closes in this tick, so Home cannot render again. CustomerAuth
   * then clears the biometric marker and key and revokes the refresh token in the background (retried if offline).
   * Android back from Home is different: it only locks (see the back handler below).
   */
  /**
   * "Keluar" (after the "Keluar dari aplikasi?" confirmation from Android back on Home): the session closes in this tick
   * but the biometric unlock stays, so signing in again can use the fingerprint. CustomerAuth.lock revokes the refresh
   * token only when biometrics are off. Log out (below) is the full clean-up.
   */
  function exitApp() {
    reset();
    setCardIntent(null);
    setCardStatus('active');
    setAccountId('');
    setPromoId('');
    setScreen(screens.login);
    auth.lock();
  }

  function logOut() {
    if (loggingOut.current) return;
    loggingOut.current = true;
    reset();
    setCardIntent(null);
    setCardStatus('active');
    setAccountId('');
    setPromoId('');
    setScreen(screens.login);
    auth.signOut()
      .catch(() => {
        Alert.alert(
          'Biometrik belum terhapus dari perangkat',
          'Login biometrik sudah dinonaktifkan. Data sisanya dibersihkan otomatis saat aplikasi dibuka lagi.',
        );
      })
      .finally(() => { loggingOut.current = false; });
  }

  useEffect(() => {
    if (Platform.OS !== 'android' || !backHandledScreens.includes(screen)) return;

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen === screens.callWaiting) {
        if (callFinished) {
          leaveCall();
        } else {
          Alert.alert('Batalkan panggilan?', 'Kamu akan keluar dari antrian Customer Service.', [
            { text: 'Lanjut menunggu', style: 'cancel' },
            { text: 'Batalkan', style: 'destructive', onPress: () => void cancel() },
          ]);
        }
      } else if (screen === screens.call) {
        if (!callFinished && callStatus === 'ONGOING') {
          Alert.alert('Tutup panggilan?', 'Panggilan akan diakhiri.', [
            { text: 'Lanjutkan', style: 'cancel' },
            { text: 'Tutup panggilan', style: 'destructive', onPress: () => void hangUp() },
          ]);
        } else {
          leaveCall();
        }
      } else if (screen === screens.callReason) {
        leaveCall();
      } else if (screen === screens.cardSettings) {
        leaveCardSettings();
      } else if (homeOverlays.includes(screen)) {
        setScreen(screens.home);
      } else {
        setScreen(screens.login);
      }
      return true;
    });
    return () => subscription.remove();
  }, [screen, callFinished, callStatus, cancel, hangUp, leaveCall, leaveCardSettings, auth]);

  return (
    <>
      <StatusBar style={screen === screens.splash ? 'light' : 'dark'} />
      {screen === screens.splash && <SplashScreen />}
      {screen === screens.login && <LoginScreen onOpenSignIn={() => openSignIn('login')} onHelp={() => setScreen(screens.support)} />}
      {screen === screens.signIn && (
        <SignInScreen
          canEnableBiometrics={authState.canEnableBiometrics}
          biometricsEnabled={authState.biometricsEnabled}
          onSignIn={auth.signIn}
          onBiometricSignIn={auth.signInWithBiometrics}
          onEnableBiometrics={auth.enableBiometrics}
          onDone={completeSignIn}
          onBack={() => setScreen(signInOrigin === 'support' ? screens.support : screens.login)}
          onHelp={() => setScreen(screens.support)}
        />
      )}
      {authState.signedIn && (screen === screens.home || homeOverlays.includes(screen)) && (
        <View style={styles.fill}>
          <View style={styles.fill} accessibilityElementsHidden={screen !== screens.home}
            importantForAccessibility={screen === screens.home ? 'auto' : 'no-hide-descendants'}>
            <HomeScreen
              onOpenCustomerCall={() => openCall('customer')}
              onLogout={logOut}
              onExit={exitApp}
              biometricsEnabled={authState.biometricsEnabled}
              backEnabled={screen === screens.home}
              onOpenAccount={id => { setAccountId(id); setScreen(screens.accountDetail); }}
              onOpenPortfolio={() => setScreen(screens.portfolio)}
              onOpenPromo={id => { setPromoId(id); setScreen(screens.promoDetail); }}
            />
          </View>
          {screen === screens.accountDetail && (
            <View style={styles.overlay}><AccountDetailScreen accountId={accountId} onBack={() => setScreen(screens.home)} /></View>
          )}
          {screen === screens.portfolio && <View style={styles.overlay}><PortfolioScreen onBack={() => setScreen(screens.home)} /></View>}
          {screen === screens.promoDetail && (
            <View style={styles.overlay}><PromoDetailScreen promoId={promoId} onBack={() => setScreen(screens.home)} /></View>
          )}
        </View>
      )}
      {screen === screens.support && (
        <SupportScreen
          biometricsEnabled={authState.biometricsEnabled}
          onBiometricSignIn={auth.signInWithBiometrics}
          onSignInRequired={() => openSignIn('support')}
          onBack={() => setScreen(screens.login)}
          onOpenGuestCall={() => openCall('guest')}
          onOpenReportLookup={() => setScreen(screens.reportLookup)}
          onOpenCardSettings={intent => { setCardIntent(intent); setScreen(screens.cardSettings); }}
        />
      )}
      {screen === screens.reportLookup && <ReportLookupScreen onBack={() => setScreen(screens.support)} />}
      {screen === screens.callReason && <CallReasonScreen onBack={leaveCall} backLabel={exitLabel} onStart={startCall} />}
      {screen === screens.callWaiting && (
        <CallWaitingScreen onExit={leaveCall} onRetry={needsSignIn ? undefined : startCall}
          exitLabel={callOrigin === 'customer' ? exitLabel : undefined} />
      )}
      {screen === screens.call && <CallScreen onExit={leaveCall} returnPlace={returnPlace} exitLabel={exitLabel} />}
      {screen === screens.cardSettings && (
        <CardSettingsScreen
          intent={cardIntent}
          cardStatus={cardStatus}
          onBlocked={() => setCardStatus('blocked')}
          onUnblocked={() => setCardStatus('active')}
          onBack={leaveCardSettings}
        />
      )}
    </>
  );
}
