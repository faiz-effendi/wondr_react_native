import { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { NativeStackNavigationOptions } from '@react-navigation/native-stack';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { SplashScreen } from '@/features/splash';
import { colors } from '@/shared/theme/colors';
import { fontAssets } from '@/shared/theme/fonts';
import { NavigationSessionProvider } from './NavigationSession';
import { navigationRef } from './navigationRef';
import TicketNotifier from './TicketNotifier';
import type { RootStackParamList } from './routes';
import { LoginRoute, SignInRoute } from './routes/authRoutes';
import { NearestBranchRoute } from './routes/branchRoutes';
import { CallReasonRoute, CallRoute, CallWaitingRoute } from './routes/callRoutes';
import { CardSettingsRoute } from './routes/cardRoutes';
import { AccountDetailRoute, HomeRoute, PortfolioRoute, PromoDetailRoute } from './routes/homeRoutes';
import { ReportHistoryRoute, ReportLookupRoute } from './routes/reportRoutes';
import { SupportRoute } from './routes/supportRoutes';

const SPLASH_MS = 1300;

const Stack = createNativeStackNavigator<RootStackParamList>();

// The screens draw their own header. The iOS swipe back stays off: it would skip the screens' own back handling.
const screenOptions: NativeStackNavigationOptions = {
  headerShown: false,
  animation: 'none',
  gestureEnabled: false,
  contentStyle: { backgroundColor: colors.white },
};

export default function AppNavigator() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const [splashDone, setSplashDone] = useState(false);
  const [navigationReady, setNavigationReady] = useState(false);

  useEffect(() => {
    if (!fontsLoaded && !fontError) return;

    const timer = setTimeout(() => setSplashDone(true), SPLASH_MS);
    return () => clearTimeout(timer);
  }, [fontsLoaded, fontError]);

  return (
    <NavigationSessionProvider>
      <StatusBar style={splashDone ? 'dark' : 'light'} />
      {splashDone ? (
        <NavigationContainer ref={navigationRef} onReady={() => setNavigationReady(true)}>
          <Stack.Navigator initialRouteName="login" screenOptions={screenOptions}>
            <Stack.Screen name="login" component={LoginRoute} />
            <Stack.Screen name="signIn" component={SignInRoute} />
            <Stack.Screen name="home" component={HomeRoute} />
            <Stack.Screen name="accountDetail" component={AccountDetailRoute} />
            <Stack.Screen name="portfolio" component={PortfolioRoute} />
            <Stack.Screen name="promoDetail" component={PromoDetailRoute} />
            <Stack.Screen name="nearestBranch" component={NearestBranchRoute} />
            <Stack.Screen name="support" component={SupportRoute} />
            <Stack.Screen name="reportLookup" component={ReportLookupRoute} />
            <Stack.Screen name="reportHistory" component={ReportHistoryRoute} />
            <Stack.Screen name="callReason" component={CallReasonRoute} />
            <Stack.Screen name="callWaiting" component={CallWaitingRoute} />
            <Stack.Screen name="call" component={CallRoute} />
            <Stack.Screen name="cardSettings" component={CardSettingsRoute} />
          </Stack.Navigator>
        </NavigationContainer>
      ) : (
        <SplashScreen />
      )}
      {/* A tap on a notification can start the app: it waits here until there is a screen to open. */}
      {navigationReady && <TicketNotifier />}
    </NavigationSessionProvider>
  );
}
