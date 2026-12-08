import { useEffect, useState } from 'react';
import { Alert, BackHandler, Platform } from 'react-native';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { fontAssets } from '../constants/Fonts';
import { screens } from '../constants/ScreenNames';
import HomeScreen from '../screens/homeScreen';
import LoginScreen from '../screens/loginScreen';
import SplashScreen from '../screens/splashScreen';
import SupportScreen from '../screens/supportScreen';
import CallScreen from '../screens/callScreen';
import CardSettingsScreen from '../screens/cardSettingsScreen';
import type { CardIntent, CardStatus, ScreenName } from '../types';

const backHandledScreens: ScreenName[] = [screens.home, screens.support, screens.call, screens.cardSettings];

export default function AppNavigator() {
  const [screen, setScreen] = useState<ScreenName>(screens.splash);
  const [cardStatus, setCardStatus] = useState<CardStatus>('active');
  const [cardIntent, setCardIntent] = useState<CardIntent | null>(null);
  const [fontsLoaded, fontError] = useFonts(fontAssets);

  useEffect(() => {
    if (!fontsLoaded && !fontError) return;

    const timer = setTimeout(() => setScreen(screens.login), 1300);
    return () => clearTimeout(timer);
  }, [fontsLoaded, fontError]);

  useEffect(() => {
    if (Platform.OS !== 'android' || !backHandledScreens.includes(screen)) return;

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen === screens.call) {
        Alert.alert('Tutup panggilan?', 'Panggilan akan diakhiri.', [
          { text: 'Lanjutkan', style: 'cancel' },
          { text: 'Tutup panggilan', style: 'destructive', onPress: () => setScreen(screens.support) },
        ]);
      } else if (screen === screens.cardSettings) {
        setScreen(screens.home);
      } else {
        setScreen(screens.login);
      }
      return true;
    });
    return () => subscription.remove();
  }, [screen]);

  return (
    <>
      <StatusBar style={screen === screens.splash ? 'light' : 'dark'} />
      {screen === screens.splash && <SplashScreen />}
      {screen === screens.login && <LoginScreen onLogin={() => setScreen(screens.home)} onHelp={() => setScreen(screens.support)} />}
      {screen === screens.home && <HomeScreen />}
      {screen === screens.support && <SupportScreen onBack={() => setScreen(screens.login)} onCall={() => setScreen(screens.call)} onOpenCardSettings={intent => { setCardIntent(intent); setScreen(screens.cardSettings); }} />}
      {screen === screens.call && <CallScreen onEndCall={() => setScreen(screens.support)} />}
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
