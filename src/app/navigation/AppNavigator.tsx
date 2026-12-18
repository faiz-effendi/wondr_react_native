import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  Alert,
  AppState,
  BackHandler,
  Platform,
  StyleSheet,
  View,
} from "react-native";
import { useFonts } from "expo-font";
import { StatusBar } from "expo-status-bar";
import { colors } from "@/shared/theme/colors";
import { fontAssets } from "@/shared/theme/fonts";
import { screens } from "./screens";
import {
  CallReasonScreen,
  CallScreen,
  CallWaitingScreen,
  useCall,
} from "@/features/call";
import type { CallReason, ConsentDecision } from "@/features/call";
import {
  AccountDetailScreen,
  HomeScreen,
  PortfolioScreen,
  PromoDetailScreen,
} from "@/features/home";
import { CustomerAuth, LoginScreen, SignInScreen } from "@/features/auth";
import { SplashScreen } from "@/features/splash";
import { SupportScreen } from "@/features/support";
import { ReportHistoryScreen, ReportLookupScreen } from "@/features/report";
import { CardSettingsScreen } from "@/features/card";
import type { CardIntent, CardStatus } from "@/shared/types";
import type { ScreenName } from "./screens";

// signIn handles its own Android back (it also covers the biometrics step), and Home asks to log out (HomeScreen).
const backHandledScreens: ScreenName[] = [
  screens.accountDetail,
  screens.portfolio,
  screens.promoDetail,
  screens.support,
  screens.callReason,
  screens.callWaiting,
  screens.call,
  screens.cardSettings,
];
// Screens drawn over the dashboard, which stays mounted underneath so its scroll positions survive.
const homeOverlays: ScreenName[] = [
  screens.accountDetail,
  screens.portfolio,
  screens.promoDetail,
];
const styles = StyleSheet.create({
  fill: { flex: 1 },
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: colors.white },
});
type CallOrigin = "customer" | "guest";
type SupportOrigin = "home" | "welcome";
/** Where the sign-in form returns to with its back button. */
type SignInOrigin = "login" | "support";

export default function AppNavigator() {
  const [screen, setScreen] = useState<ScreenName>(screens.splash);
  const [cardStatus, setCardStatus] = useState<CardStatus>("active");
  const [cardIntent, setCardIntent] = useState<CardIntent | null>(null);
  const [callOrigin, setCallOrigin] = useState<CallOrigin>("guest");
  // Answer from the consent dialog before queueing (R03); "Coba Lagi" reuses it instead of asking again.
  const [consentDecision, setConsentDecision] = useState<ConsentDecision>("DECLINED");
  const [accountId, setAccountId] = useState("");
  const [promoId, setPromoId] = useState("");
  const [auth] = useState(() => new CustomerAuth());
  const loggingOut = useRef(false);
  const [supportOrigin, setSupportOrigin] = useState<SupportOrigin>("welcome");
  const [signInOrigin, setSignInOrigin] = useState<SignInOrigin>("login");
  const authState = useSyncExternalStore(auth.subscribe, auth.getSnapshot);
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const {
    state: callState,
    startGuestCall,
    startCustomerCall,
    cancel,
    hangUp,
    reset,
  } = useCall();
  const callStatus = callState.call?.status;
  const callFinished =
    callState.phase === "ended" || callState.phase === "idle";
  const needsSignIn = callOrigin === "customer" && !authState.signedIn;
  const exitLabel = needsSignIn ? "Masuk kembali" : "Kembali ke Bantuan";
  const supportBackLabel =
    supportOrigin === "home" && authState.signedIn
      ? "Kembali ke beranda"
      : "Kembali ke login";

  const resetToWelcome = useCallback(() => {
    reset();
    setCardIntent(null);
    setCardStatus("active");
    setSupportOrigin("welcome");
    setAccountId("");
    setPromoId("");
    setScreen(screens.login);
  }, [reset]);

  const requestReportSignIn = useCallback(() => {
    if (auth.getSnapshot().signedIn) auth.lock();
    resetToWelcome();
    setSignInOrigin("login");
    setScreen(screens.signIn);
  }, [auth, resetToWelcome]);

  const returnFromReports = useCallback(() => setScreen(screens.support), []);

  useEffect(() => {
    void auth.initialize();
    // Revocations that failed offline are retried while the app runs, and again whenever it comes back to the front.
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") auth.retryRevocations();
    });
    return () => subscription.remove();
  }, [auth]);

  useEffect(() => {
    if (!fontsLoaded && !fontError) return;

    const timer = setTimeout(() => setScreen(screens.login), 1300);
    return () => clearTimeout(timer);
  }, [fontsLoaded, fontError]);

  useEffect(() => {
    if (
      screen === screens.callWaiting &&
      (callStatus === "ONGOING" || callState.answeredLocalAt !== null)
    ) {
      setScreen(screens.call);
    }
  }, [screen, callStatus, callState.answeredLocalAt]);

  useEffect(() => {
    if (authState.signedIn) return;
    if (screen === screens.cardSettings) resetToWelcome();
    if (screen === screens.reportHistory) requestReportSignIn();
  }, [screen, authState.signedIn, resetToWelcome, requestReportSignIn]);

  const leaveSupport = useCallback(() => {
    if (supportOrigin === "welcome") setScreen(screens.login);
    else if (auth.getSnapshot().signedIn) setScreen(screens.home);
    else resetToWelcome();
  }, [auth, supportOrigin, resetToWelcome]);

  const leaveCall = useCallback(() => {
    if (callOrigin === "customer" && !auth.getSnapshot().signedIn) {
      resetToWelcome();
    } else {
      reset();
      setScreen(screens.support);
    }
  }, [auth, callOrigin, reset, resetToWelcome]);

  const leaveCardSettings = useCallback(() => {
    if (auth.getSnapshot().signedIn) {
      setCardIntent(null);
      setScreen(screens.home);
    } else {
      resetToWelcome();
    }
  }, [auth, resetToWelcome]);

  function openSupport(origin: SupportOrigin) {
    setSupportOrigin(origin);
    setScreen(screens.support);
  }

  function openCall() {
    const origin = auth.getSnapshot().signedIn ? "customer" : "guest";
    setCallOrigin(origin);
    setScreen(screens.callReason);
  }

  function startCall(reason: CallReason, consent: ConsentDecision) {
    setConsentDecision(consent);
    if (callOrigin === "customer") {
      if (!auth.getSnapshot().signedIn) {
        leaveCall();
        return;
      }
      void startCustomerCall(reason, auth.getAccessToken, consent);
    } else {
      void startGuestCall(reason, consent);
    }
    setScreen(screens.callWaiting);
  }

  function openSignIn(origin: SignInOrigin) {
    setSignInOrigin(origin);
    setScreen(screens.signIn);
  }

  function openReports() {
    if (auth.getSnapshot().signedIn) setScreen(screens.reportHistory);
    else if (authState.signedIn) requestReportSignIn();
    else setScreen(screens.reportLookup);
  }

  function openCardSettings(intent: CardIntent) {
    if (!auth.getSnapshot().signedIn) {
      openSignIn("support");
      return;
    }
    setCardIntent(intent);
    setScreen(screens.cardSettings);
  }

  function completeSignIn() {
    if (!auth.getSnapshot().signedIn) return;
    reset();
    setScreen(screens.home);
  }

  function exitApp() {
    resetToWelcome();
    auth.lock();
  }

  function logOut() {
    if (loggingOut.current) return;
    loggingOut.current = true;
    resetToWelcome();
    auth
      .signOut()
      .catch(() => {
        Alert.alert(
          "Biometrik belum terhapus dari perangkat",
          "Login biometrik sudah dinonaktifkan. Data sisanya dibersihkan otomatis saat aplikasi dibuka lagi.",
        );
      })
      .finally(() => {
        loggingOut.current = false;
      });
  }

  useEffect(() => {
    if (Platform.OS !== "android" || !backHandledScreens.includes(screen))
      return;

    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        if (screen === screens.callWaiting) {
          if (callFinished) {
            leaveCall();
          } else {
            Alert.alert(
              "Batalkan panggilan?",
              "Kamu akan keluar dari antrian Customer Service.",
              [
                { text: "Lanjut menunggu", style: "cancel" },
                {
                  text: "Batalkan",
                  style: "destructive",
                  onPress: () => void cancel(),
                },
              ],
            );
          }
        } else if (screen === screens.call) {
          if (!callFinished && callStatus === "ONGOING") {
            Alert.alert("Tutup panggilan?", "Panggilan akan diakhiri.", [
              { text: "Lanjutkan", style: "cancel" },
              {
                text: "Tutup panggilan",
                style: "destructive",
                onPress: () => void hangUp(),
              },
            ]);
          } else {
            leaveCall();
          }
        } else if (screen === screens.callReason) {
          leaveCall();
        } else if (screen === screens.cardSettings) {
          leaveCardSettings();
        } else if (screen === screens.support) {
          leaveSupport();
        } else {
          setScreen(screens.home);
        }
        return true;
      },
    );
    return () => subscription.remove();
  }, [
    screen,
    callFinished,
    callStatus,
    cancel,
    hangUp,
    leaveCall,
    leaveCardSettings,
    leaveSupport,
  ]);

  return (
    <>
      <StatusBar style={screen === screens.splash ? "light" : "dark"} />
      {screen === screens.splash && <SplashScreen />}
      {screen === screens.login && (
        <LoginScreen
          onOpenSignIn={() => openSignIn("login")}
          onHelp={() => openSupport("welcome")}
        />
      )}
      {screen === screens.signIn && (
        <SignInScreen
          canEnableBiometrics={authState.canEnableBiometrics}
          biometricsEnabled={authState.biometricsEnabled}
          onSignIn={auth.signIn}
          onBiometricSignIn={auth.signInWithBiometrics}
          onEnableBiometrics={auth.enableBiometrics}
          onDone={completeSignIn}
          onBack={() =>
            setScreen(
              signInOrigin === "support" ? screens.support : screens.login,
            )
          }
          onHelp={() => openSupport("welcome")}
        />
      )}
      {authState.signedIn &&
        (screen === screens.home || homeOverlays.includes(screen)) && (
          <View style={styles.fill}>
            <View
              style={styles.fill}
              accessibilityElementsHidden={screen !== screens.home}
              importantForAccessibility={
                screen === screens.home ? "auto" : "no-hide-descendants"
              }
            >
              <HomeScreen
                onOpenHelp={() => openSupport("home")}
                onLogout={logOut}
                onExit={exitApp}
                biometricsEnabled={authState.biometricsEnabled}
                backEnabled={screen === screens.home}
                onOpenAccount={(id) => {
                  setAccountId(id);
                  setScreen(screens.accountDetail);
                }}
                onOpenPortfolio={() => setScreen(screens.portfolio)}
                onOpenPromo={(id) => {
                  setPromoId(id);
                  setScreen(screens.promoDetail);
                }}
              />
            </View>
            {screen === screens.accountDetail && (
              <View style={styles.overlay}>
                <AccountDetailScreen
                  accountId={accountId}
                  onBack={() => setScreen(screens.home)}
                />
              </View>
            )}
            {screen === screens.portfolio && (
              <View style={styles.overlay}>
                <PortfolioScreen onBack={() => setScreen(screens.home)} />
              </View>
            )}
            {screen === screens.promoDetail && (
              <View style={styles.overlay}>
                <PromoDetailScreen
                  promoId={promoId}
                  onBack={() => setScreen(screens.home)}
                />
              </View>
            )}
          </View>
        )}
      {screen === screens.support && (
        <SupportScreen
          signedIn={authState.signedIn}
          biometricsEnabled={authState.biometricsEnabled}
          onBiometricSignIn={auth.signInWithBiometrics}
          onSignInRequired={() => openSignIn("support")}
          backLabel={supportBackLabel}
          onBack={leaveSupport}
          onOpenCall={openCall}
          onOpenReports={openReports}
          onOpenCardSettings={openCardSettings}
        />
      )}
      {screen === screens.reportLookup && (
        <ReportLookupScreen onBack={returnFromReports} />
      )}
      {screen === screens.reportHistory && authState.signedIn && (
        <ReportHistoryScreen
          getAccessToken={auth.getAccessToken}
          onBack={returnFromReports}
          onSessionExpired={requestReportSignIn}
        />
      )}
      {screen === screens.callReason && (
        <CallReasonScreen
          onBack={leaveCall}
          backLabel={exitLabel}
          onStart={startCall}
        />
      )}
      {screen === screens.callWaiting && (
        <CallWaitingScreen
          onExit={leaveCall}
          onRetry={needsSignIn ? undefined : reason => startCall(reason, consentDecision)}
          exitLabel={callOrigin === "customer" ? exitLabel : undefined}
        />
      )}
      {screen === screens.call && (
        <CallScreen
          onExit={leaveCall}
          returnPlace="Bantuan"
          exitLabel={exitLabel}
        />
      )}
      {screen === screens.cardSettings && authState.signedIn && (
        <CardSettingsScreen
          intent={cardIntent}
          cardStatus={cardStatus}
          onBlocked={() => setCardStatus("blocked")}
          onUnblocked={() => setCardStatus("active")}
          onBack={leaveCardSettings}
        />
      )}
    </>
  );
}
