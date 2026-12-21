import type { Shortcut } from "@/shared/types";
import type { Styles } from "./styles";
import { useEffect, useState } from "react";
import {
  BackHandler,
  Image,
  Platform,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Button from "@/shared/components/Button";
import Brand from "@/shared/components/Brand";
import ConfirmDialog from "@/shared/components/ConfirmDialog";
import HorizontalCarousel from "@/shared/components/HorizontalCarousel";
import ShortcutGrid from "@/shared/components/ShortcutGrid";
import WondrIcon from "@/shared/components/WondrIcon";
import { colors } from "@/shared/theme/colors";
import { images } from "@/shared/theme/images";
import useScreenStyles from "@/shared/hooks/useScreenStyles";
import { globalStyles } from "@/shared/theme/globalStyles";
import PromoCard, { PROMO_WIDTH } from "../../components/PromoCard";
import { accounts, promos } from "../../data";
import { createStyles } from "./styles";

const shortcuts: Shortcut[] = [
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
  { label: "Lifestyle", icon: "shopping-outline", color: colors.violet },
  { label: "See All", icon: "view-grid-outline" },
];

const dimensions = ["Insights", "Transactions", "Growth"];

interface HeaderActions {
  onOpenHelp: () => void;
  onLogout: () => void;
}

interface HomeScreenProps extends HeaderActions {
  /** "Keluar" from Android back: ends the session but keeps biometric sign-in (AppNavigator.exitApp). */
  onExit: () => void;
  /** Biometric sign-in is set up, so the exit dialog can promise a fingerprint sign-in next time. */
  biometricsEnabled: boolean;
  /** Home is the visible screen (not under a detail overlay): Android back then asks to leave the app. */
  backEnabled: boolean;
  onOpenAccount: (accountId: string) => void;
  onOpenPortfolio: () => void;
  onOpenPromo: (promoId: string) => void;
}

interface DashboardHeaderProps extends HeaderActions {
  top: number;
  unit: number;
  styles: Styles;
}

function DashboardHeader({
  top,
  unit,
  styles,
  onOpenHelp,
  onLogout,
}: DashboardHeaderProps) {
  return (
    <View style={[styles.header, { paddingTop: top }]}>
      <View style={styles.headerRow}>
        <Brand width={87 * unit} />
        <View style={styles.headerActions}>
          <Button label="Points" style={[styles.pill, styles.points]}>
            <Image
              source={images.pointsOutline}
              resizeMode="stretch"
              style={[styles.cardArt, styles.pointsArt]}
            />
            <WondrIcon name="star-circle-outline" size={15 * unit} />
            <Text style={styles.pointsText}>Points</Text>
          </Button>
          <Button
            label="Log out"
            onPress={onLogout}
            style={[styles.pill, styles.logout]}
          >
            <WondrIcon name="exit-to-app" size={16 * unit} />
          </Button>
        </View>
      </View>
      <View style={styles.profileRow}>
        <Button label="Profile" style={styles.profile}>
          <WondrIcon name="account-circle-outline" size={23 * unit} />
          <Text style={styles.heading}>Hai!</Text>
        </Button>
        <View style={styles.profileActions}>
          <Button label="Notifications" style={styles.profileAction}>
            <View style={styles.profileActionIcon}>
              <WondrIcon name="bell-outline" size={22 * unit} />
              <View style={styles.notificationDot} />
            </View>
            <Text style={styles.caption}>Notifications</Text>
          </Button>
          <Button label="Receipt" style={styles.profileAction}>
            <View style={styles.profileActionIcon}>
              <WondrIcon name="receipt-text-outline" size={22 * unit} />
            </View>
            <Text style={styles.caption}>Receipt</Text>
          </Button>
          <Button
            label="Help"
            onPress={onOpenHelp}
            style={styles.profileAction}
          >
            <WondrIcon name="headset" size={24 * unit} />
            <Text style={styles.caption}>Help</Text>
          </Button>
        </View>
      </View>
      <View style={styles.segment}>
        {dimensions.map((label) => {
          const active = label === "Transactions";
          return (
            <Button
              key={label}
              label={label}
              style={[styles.segmentItem, active && styles.segmentActive]}
            >
              <Text
                style={[
                  styles.segmentLabel,
                  active && styles.segmentLabelActive,
                ]}
              >
                {label}
              </Text>
            </Button>
          );
        })}
      </View>
    </View>
  );
}

interface SectionHeadingProps {
  title: string;
  action?: string;
  styles: Styles;
}

function SectionHeading({ title, action, styles }: SectionHeadingProps) {
  return (
    <View style={styles.sectionHeading}>
      <Text accessibilityRole="header" style={styles.heading}>
        {title}
      </Text>
      {action && (
        <Button label={`${action} ${title}`} style={styles.headingAction}>
          <Text style={styles.link}>{action}</Text>
        </Button>
      )}
    </View>
  );
}

interface UnitStylesProps {
  unit: number;
  styles: Styles;
}

interface AccountSectionProps extends UnitStylesProps {
  onOpenAccount: (accountId: string) => void;
  onOpenPortfolio: () => void;
}

function AccountSection({
  unit,
  styles,
  onOpenAccount,
  onOpenPortfolio,
}: AccountSectionProps) {
  return (
    <View style={styles.accounts}>
      <SectionHeading
        title="Your transaction accounts"
        action="See All"
        styles={styles}
      />
      <View style={styles.cards}>
        <HorizontalCarousel
          itemWidths={[66 * unit, ...accounts.map(() => 250 * unit)]}
          gap={4 * unit}
          padding={24 * unit}
          unit={unit}
          dotsGap={12 * unit}
        >
          <Button
            label="See Portfolio"
            onPress={onOpenPortfolio}
            style={styles.portfolio}
          >
            <Image
              source={images.portfolioCurve}
              resizeMode="stretch"
              style={[styles.cardArt, styles.portfolioArt]}
            />
            <View style={styles.portfolioIcon}>
              <WondrIcon name="chart-pie-outline" size={21 * unit} />
            </View>
            <Text style={styles.portfolioText}>{"See\nPortfolio"}</Text>
          </Button>
          {accounts.map((account) => {
            const ink = account.lightText ? styles.lightText : null;
            return (
              <Button
                key={account.id}
                label={`${account.name}, ${account.number}`}
                onPress={() => onOpenAccount(account.id)}
                style={[styles.account, { backgroundColor: account.color }]}
              >
                <Image
                  source={images.accountCurve}
                  resizeMode="stretch"
                  style={[styles.cardArt, styles.accountArt]}
                />
                {account.primary ? (
                  <View style={styles.primary}>
                    <Text style={styles.primaryText}>Primary</Text>
                  </View>
                ) : null}
                <Text style={[styles.accountName, ink]}>{account.name}</Text>
                <Text style={[styles.accountNumber, ink]}>
                  {account.number}
                </Text>
                <Text style={[styles.balanceCaption, ink]}>
                  Available balance
                </Text>
                <View style={styles.balanceRow}>
                  <Text
                    style={[styles.balance, ink]}
                    accessibilityLabel="Balance hidden"
                  >
                    Rp********
                  </Text>
                  <Button label="Show balance" style={styles.eye}>
                    <WondrIcon
                      name="eye-outline"
                      size={15 * unit}
                      color={account.lightText ? colors.white : colors.ink}
                    />
                  </Button>
                </View>
              </Button>
            );
          })}
        </HorizontalCarousel>
      </View>
    </View>
  );
}

interface PromoSectionProps extends UnitStylesProps {
  onOpenPromo: (promoId: string) => void;
}

function PromoSection({ unit, styles, onOpenPromo }: PromoSectionProps) {
  return (
    <View style={styles.promoSection}>
      <SectionHeading title="Promos for you" action="See All" styles={styles} />
      <View style={styles.promoRow}>
        <HorizontalCarousel
          itemWidths={promos.map(() => PROMO_WIDTH * unit)}
          gap={12 * unit}
          padding={24 * unit}
          unit={unit}
          dotsGap={16 * unit}
          smallDots
        >
          {promos.map((promo) => (
            <PromoCard
              key={promo.id}
              promo={promo}
              onPress={() => onOpenPromo(promo.id)}
            />
          ))}
        </HorizontalCarousel>
      </View>
    </View>
  );
}

interface UnitStylesProps {
  unit: number;
  styles: Styles;
}

function TopUps({ unit, styles }: UnitStylesProps) {
  return (
    <View style={styles.topUps}>
      <SectionHeading title="Your top-ups" styles={styles} />
      <View style={styles.topUpCards}>
        <Button label="GoPay, balance Rp3.962" style={styles.wallet}>
          <View style={styles.walletArtwork}>
            <View style={styles.walletIcon}>
              <WondrIcon name="wallet" size={24 * unit} color={colors.white} />
            </View>
          </View>
          <View style={styles.walletCopy}>
            <Text style={styles.heading}>GoPay</Text>
            <Text style={styles.caption}>Balance:</Text>
            <Text style={styles.heading}>Rp3.962</Text>
          </View>
        </Button>
        <View style={styles.linkWallet}>
          <Image
            source={images.linkAja}
            resizeMode="cover"
            style={styles.linkIcon}
          />
          <Text style={styles.linkCopy}>
            Top-up your <Text style={styles.linkStrong}>LinkAja</Text> here!
          </Text>
          <Button label="Link LinkAja" style={styles.linkPill}>
            <Text style={styles.pointsText}>Link</Text>
          </Button>
        </View>
      </View>
    </View>
  );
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
}: HomeScreenProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const insets = useSafeAreaInsets();
  // Log out asks first (FigCraft 03h). Android back while it is open only closes it (Modal onRequestClose).
  const [confirmLogout, setConfirmLogout] = useState(false);
  // Android back asks "Keluar dari aplikasi?": leaving keeps biometric sign-in, unlike the Log out button above.
  const [confirmExit, setConfirmExit] = useState(false);

  useEffect(() => {
    if (Platform.OS !== "android" || !backEnabled) return undefined;
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        setConfirmExit(true);
        return true;
      },
    );
    return () => subscription.remove();
  }, [backEnabled]);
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
          styles={styles}
          unit={unit}
          top={Math.max(58 * unit, insets.top + 25 * unit)}
          onOpenHelp={onOpenHelp}
          onLogout={() => setConfirmLogout(true)}
        />
        <AccountSection
          styles={styles}
          unit={unit}
          onOpenAccount={onOpenAccount}
          onOpenPortfolio={onOpenPortfolio}
        />
        <View style={styles.picks}>
          <SectionHeading
            title="Your top picks"
            action="Edit"
            styles={styles}
          />
          <View style={styles.picksGrid}>
            <ShortcutGrid items={shortcuts} />
          </View>
        </View>
        <PromoSection styles={styles} unit={unit} onOpenPromo={onOpenPromo} />
        <TopUps styles={styles} unit={unit} />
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
