import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { Alert, BackHandler, Platform } from 'react-native';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { fontAssets } from '@/shared/theme/fonts';
import { screens } from './screens';
import { CallReasonScreen, CallScreen, CallWaitingScreen, useCall } from '@/features/call';
import type { CallReason } from '@/features/call';
import { HomeScreen } from '@/features/home';
import { CustomerAuth, LoginScreen } from '@/features/auth';
import { SplashScreen } from '@/features/splash';
import { SupportScreen } from '@/features/support';
import { ReportLookupScreen } from '@/features/report';
import { CardSettingsScreen } from '@/features/card';
import type { CardIntent, CardStatus } from '@/shared/types';
import type { ScreenName } from './screens';

const backHandledScreens: ScreenName[] = [screens.home, screens.support, screens.callReason, screens.callWaiting, screens.call, screens.cardSettings];
type CallOrigin = 'customer' | 'guest';

export default function AppNavigator() {
  const [screen, setScreen] = useState<ScreenName>(screens.splash);
  const [cardStatus, setCardStatus] = useState<CardStatus>('active');
  const [cardIntent, setCardIntent] = useState<CardIntent | null>(null);
  const [callOrigin, setCallOrigin] = useState<CallOrigin>('guest');
  const [auth] = useState(() => new CustomerAuth());
  const authState = useSyncExternalStore(auth.subscribe, auth.getSnapshot);
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const { state: callState, startGuestCall, startCustomerCall, cancel, hangUp, reset } = useCall();
  const callStatus = callState.call?.status;
  const callFinished = callState.phase === 'ended' || callState.phase === 'idle';
  const returnPlace = callOrigin === 'customer' ? 'Beranda' : 'Bantuan';
  const needsSignIn = callOrigin === 'customer' && !authState.signedIn;
  const exitLabel = needsSignIn ? 'Masuk kembali' : `Kembali ke ${returnPlace}`;

  useEffect(() => { void auth.initialize(); }, [auth]);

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

  function completeSignIn() {
    if (!auth.getSnapshot().signedIn) return;
    reset();
    setScreen(screens.home);
  }

  function logOut() {
    reset();
    setCardIntent(null);
    setCardStatus('active');
    setScreen(screens.login);
    void auth.signOut().catch(() => {
      Alert.alert('Biometrik belum bisa dihapus', 'Biometrik dinonaktifkan untuk sesi aplikasi ini.');
    });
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
      } else {
        if (screen === screens.home) auth.lock();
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
      {screen === screens.login && (
        <LoginScreen
          canEnableBiometrics={authState.canEnableBiometrics}
          biometricsEnabled={authState.biometricsEnabled}
          onSignIn={auth.signIn}
          onBiometricSignIn={auth.signInWithBiometrics}
          onEnableBiometrics={auth.enableBiometrics}
          onLogin={completeSignIn}
          onHelp={() => setScreen(screens.support)}
        />
      )}
      {screen === screens.home && authState.signedIn && <HomeScreen onOpenCustomerCall={() => openCall('customer')} onLogout={logOut} />}
      {screen === screens.support && (
        <SupportScreen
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
