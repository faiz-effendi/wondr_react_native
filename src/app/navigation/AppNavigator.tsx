import { useEffect, useState } from 'react';
import { Alert, BackHandler, Platform } from 'react-native';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { fontAssets } from '@/shared/theme/fonts';
import { screens } from './screens';
import { CallReasonScreen, CallScreen, CallWaitingScreen, useCall } from '@/features/call';
import { HomeScreen } from '@/features/home';
import { LoginScreen } from '@/features/auth';
import { SplashScreen } from '@/features/splash';
import { SupportScreen } from '@/features/support';
import { ReportLookupScreen } from '@/features/report';
import { CardSettingsScreen } from '@/features/card';
import type { CardIntent, CardStatus } from '@/shared/types';
import type { ScreenName } from './screens';

const backHandledScreens: ScreenName[] = [screens.home, screens.support, screens.callReason, screens.callWaiting, screens.call, screens.cardSettings];

export default function AppNavigator() {
  const [screen, setScreen] = useState<ScreenName>(screens.splash);
  const [cardStatus, setCardStatus] = useState<CardStatus>('active');
  const [cardIntent, setCardIntent] = useState<CardIntent | null>(null);
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const { state: callState, cancel, hangUp, reset } = useCall();
  const callStatus = callState.call?.status;
  const callFinished = callState.phase === 'ended' || callState.phase === 'idle';

  useEffect(() => {
    if (!fontsLoaded && !fontError) return;

    const timer = setTimeout(() => setScreen(screens.login), 1300);
    return () => clearTimeout(timer);
  }, [fontsLoaded, fontError]);

  // The agent answered: leave the waiting screen for the live call screen.
  useEffect(() => {
    if (screen === screens.callWaiting && callStatus === 'ONGOING') setScreen(screens.call);
  }, [screen, callStatus]);

  useEffect(() => {
    if (Platform.OS !== 'android' || !backHandledScreens.includes(screen)) return;

    const leaveCall = () => {
      reset();
      setScreen(screens.support);
    };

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
        setScreen(screens.support);
      } else if (screen === screens.cardSettings) {
        setScreen(screens.home);
      } else {
        setScreen(screens.login);
      }
      return true;
    });
    return () => subscription.remove();
  }, [screen, callFinished, callStatus, cancel, hangUp, reset]);

  return (
    <>
      <StatusBar style={screen === screens.splash ? 'light' : 'dark'} />
      {screen === screens.splash && <SplashScreen />}
      {screen === screens.login && <LoginScreen onLogin={() => setScreen(screens.home)} onHelp={() => setScreen(screens.support)} />}
      {screen === screens.home && <HomeScreen />}
      {screen === screens.support && (
        <SupportScreen
          onBack={() => setScreen(screens.login)}
          onOpenGuestCall={() => setScreen(screens.callReason)}
          onOpenReportLookup={() => setScreen(screens.reportLookup)}
          onOpenCardSettings={intent => { setCardIntent(intent); setScreen(screens.cardSettings); }}
        />
      )}
      {screen === screens.reportLookup && <ReportLookupScreen onBack={() => setScreen(screens.support)} />}
      {screen === screens.callReason && <CallReasonScreen onBack={() => setScreen(screens.support)} onStarted={() => setScreen(screens.callWaiting)} />}
      {screen === screens.callWaiting && <CallWaitingScreen onExit={() => setScreen(screens.support)} />}
      {screen === screens.call && <CallScreen onExit={() => { reset(); setScreen(screens.support); }} />}
      {screen === screens.cardSettings && (
        <CardSettingsScreen
          intent={cardIntent}
          cardStatus={cardStatus}
          onBlocked={() => setCardStatus('blocked')}
          onUnblocked={() => setCardStatus('active')}
          onBack={() => setScreen(screens.home)}
        />
      )}
    </>
  );
}
