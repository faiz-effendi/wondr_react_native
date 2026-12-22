import type { Shortcut } from "@/shared/types";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, ConfirmDialog, SectionHeading, ShortcutGrid, WondrIcon } from "@/shared/components";
import { colors } from "@/shared/theme/colors";
import useScreenStyles from "@/shared/hooks/useScreenStyles";
import useAndroidBack from "@/shared/hooks/useAndroidBack";
import { globalStyles } from "@/shared/theme/globalStyles";
import AccountSection from "../../components/AccountSection";
import DashboardHeader from "../../components/DashboardHeader";
import PromoSection from "../../components/PromoSection";
import TopUps from "../../components/TopUps";
import { createSectionHeadingStyles } from "../../components/sectionHeadingStyles";
import { createStyles } from "./styles";

const createShortcuts = (onOpenBranches: () => void): Shortcut[] => [
  { label: "Transfer", icon: "send-outline", color: colors.turquoise },
  { label: "TapCash", icon: "tapcash", color: colors.orange },
  { label: "Pay & Buy", icon: "pay-and-buy", color: colors.blue },
  { label: "E-Wallet", icon: "wallet-plus-outline", color: colors.turquoise },
  {
    label: "Virtual\nAccount",
    icon: "card-plus-outline",
    color: colors.turquoise,
  },
  {
    label: "Overseas\nTransfer",
    icon: "earth-arrow-right",
    color: colors.turquoise,
  },
  {
    label: "Nearest\nATM",
    icon: "map-marker-radius-outline",
    color: colors.violet,
    onPress: onOpenBranches,
  },
  { label: "See All", icon: "view-grid-outline" },
];

interface HomeScreenProps {
  onOpenHelp: () => void;
  onLogout: () => void;
  /** "Keluar" from Android back: ends the session but keeps biometric sign-in (exitApp in NavigationSession). */
  onExit: () => void;
  /** Biometric sign-in is set up, so the exit dialog can promise a fingerprint sign-in next time. */
  biometricsEnabled: boolean;
  /** Home is the visible screen (it stays mounted under the screens it opens): Android back then asks to leave the app. */
  backEnabled: boolean;
  onOpenAccount: (accountId: string) => void;
  onOpenPortfolio: () => void;
  onOpenPromo: (promoId: string) => void;
  onOpenBranches: () => void;
}

export default function HomeScreen({
  onOpenHelp,
  onLogout,
  onExit,
  biometricsEnabled,
  backEnabled,
  onOpenAccount,
  onOpenPortfolio,
  onOpenPromo,
  onOpenBranches,
}: HomeScreenProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const heading = useScreenStyles(createSectionHeadingStyles).styles;
  const insets = useSafeAreaInsets();
  // Log out asks first (FigCraft 03h). Android back while it is open only closes it (Modal onRequestClose).
  const [confirmLogout, setConfirmLogout] = useState(false);
  // Android back asks "Keluar dari aplikasi?": leaving keeps biometric sign-in, unlike the Log out button above.
  const [confirmExit, setConfirmExit] = useState(false);

  useAndroidBack(() => setConfirmExit(true), backEnabled);
  const qrButtonHeight = 48 * unit;
  const qrButtonBottom = 24 * unit + insets.bottom;

  return (
    <View style={globalStyles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        style={styles.scroll}
        contentContainerStyle={{
          paddingBottom: 26 * unit + qrButtonHeight + qrButtonBottom,
        }}
      >
        <DashboardHeader
          top={Math.max(58 * unit, insets.top + 25 * unit)}
          onOpenHelp={onOpenHelp}
          onLogout={() => setConfirmLogout(true)}
        />
        <AccountSection
          onOpenAccount={onOpenAccount}
          onOpenPortfolio={onOpenPortfolio}
        />
        <View style={styles.picks}>
          <SectionHeading title="Your top picks" actionLabel="Edit" style={heading.sectionHeading} titleStyle={heading.heading} actionStyle={heading.headingAction} actionTextStyle={heading.link} />
          <View style={styles.picksGrid}>
            <ShortcutGrid items={createShortcuts(onOpenBranches)} />
          </View>
        </View>
        <PromoSection onOpenPromo={onOpenPromo} />
        <TopUps />
      </ScrollView>
      <Button
        label="QRIS"
        style={[
          styles.qrButton,
          { height: qrButtonHeight, bottom: qrButtonBottom },
        ]}
      >
        <WondrIcon name="qris" size={33 * unit} color={colors.white} />
      </Button>
      <ConfirmDialog
        visible={confirmLogout}
        title="Keluar dari akun?"
        message="Kamu perlu masuk lagi dengan nomor HP dan kata sandi."
        confirmLabel="Keluar"
        confirmVariant="danger"
        onConfirm={() => {
          setConfirmLogout(false);
          onLogout();
        }}
        onCancel={() => setConfirmLogout(false)}
      />
      <ConfirmDialog
        visible={confirmExit}
        title="Keluar dari aplikasi?"
        message={
          biometricsEnabled
            ? "Kamu bisa masuk lagi dengan biometrik nanti."
            : "Sesi kamu akan ditutup. Masuk dengan biometrik belum diatur."
        }
        confirmLabel="Keluar"
        onConfirm={() => {
          setConfirmExit(false);
          onExit();
        }}
        onCancel={() => setConfirmExit(false)}
      />
    </View>
  );
}
