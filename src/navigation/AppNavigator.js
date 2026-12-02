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

export default function AppNavigator() {
  const [screen, setScreen] = useState(screens.splash);
  const [fontsLoaded, fontError] = useFonts(fontAssets);

  useEffect(() => {
    if (!fontsLoaded && !fontError) return;

    const timer = setTimeout(() => setScreen(screens.login), 1300);
    return () => clearTimeout(timer);
  }, [fontsLoaded, fontError]);

  useEffect(() => {
    if (Platform.OS !== 'android' || ![screens.home, screens.support, screens.call].includes(screen)) return;

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen === screens.call) {
        Alert.alert('Tutup panggilan?', 'Panggilan akan diakhiri.', [
          { text: 'Lanjutkan', style: 'cancel' },
          { text: 'Tutup panggilan', style: 'destructive', onPress: () => setScreen(screens.support) },
        ]);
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
      {screen === screens.support && <SupportScreen onBack={() => setScreen(screens.login)} onCall={() => setScreen(screens.call)} />}
      {screen === screens.call && <CallScreen onEndCall={() => setScreen(screens.support)} />}
    </>
  );
}
