import type { Shortcut } from '@/shared/types';
import type { Styles } from './styles';
import { Image, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Button from '@/shared/components/Button';
import Brand from '@/shared/components/Brand';
import CarouselDots from '@/shared/components/CarouselDots';
import PartnerMarks from '@/shared/components/PartnerMarks';
import ShortcutGrid from '@/shared/components/ShortcutGrid';
import WondrIcon from '@/shared/components/WondrIcon';
import { colors } from '@/shared/theme/colors';
import { images } from '@/shared/theme/images';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { globalStyles } from '@/shared/theme/globalStyles';
import { createStyles } from './styles';

const shortcuts: Shortcut[] = [
  { label: 'Transfer', icon: 'send-outline', color: colors.turquoise },
  { label: 'TapCash', icon: 'tapcash', color: colors.orange },
  { label: 'Pay & Buy', icon: 'pay-and-buy', color: colors.blue },
  { label: 'E-Wallet', icon: 'wallet-plus-outline', color: colors.turquoise },
  { label: 'Virtual\nAccount', icon: 'card-plus-outline', color: colors.turquoise },
  { label: 'Overseas\nTransfer', icon: 'earth-arrow-right', color: colors.turquoise },
  { label: 'Lifestyle', icon: 'shopping-outline', color: colors.violet },
  { label: 'See All', icon: 'view-grid-outline' },
];

const dimensions = ['Insights', 'Transactions', 'Growth'];

interface HomeScreenProps {
  onOpenCustomerCall: () => void;
  onLogout: () => void;
}

interface DashboardHeaderProps extends HomeScreenProps { top: number; unit: number; styles: Styles }

function DashboardHeader({ top, unit, styles, onOpenCustomerCall, onLogout }: DashboardHeaderProps) {
  return (
    <View style={[styles.header, { paddingTop: top }]}>
      <View style={styles.headerRow}>
        <Brand width={87 * unit} />
        <View style={styles.headerActions}>
          <Button label="Points" style={[styles.pill, styles.points]}>
            <Image source={images.pointsOutline} resizeMode="stretch" style={styles.cardArt} />
            <WondrIcon name="star-circle-outline" size={15 * unit} />
            <Text style={styles.pointsText}>Points</Text>
          </Button>
          <Button label="Log out" onPress={onLogout} style={[styles.pill, styles.logout]}>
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
            <View>
              <WondrIcon name="bell-outline" size={22 * unit} />
              <View style={styles.notificationDot} />
            </View>
            <Text style={styles.caption}>Notifications</Text>
          </Button>
          <Button label="Receipt" style={styles.profileAction}>
            <WondrIcon name="receipt-text-outline" size={22 * unit} />
            <Text style={styles.caption}>Receipt</Text>
          </Button>
          <Button label="Telepon CS" onPress={onOpenCustomerCall} style={styles.profileAction}>
            <WondrIcon name="phone-outline" size={22 * unit} />
            <Text style={styles.caption}>Telepon CS</Text>
          </Button>
        </View>
      </View>
      <View style={styles.segment}>
        {dimensions.map(label => {
          const active = label === 'Transactions';
          return (
            <Button key={label} label={label} style={[styles.segmentItem, active && styles.segmentActive]}>
              <Text style={[styles.segmentLabel, active && styles.segmentLabelActive]}>{label}</Text>
            </Button>
          );
        })}
      </View>
    </View>
  );
}

interface SectionHeadingProps { title: string; action?: string; styles: Styles }

function SectionHeading({ title, action, styles }: SectionHeadingProps) {
  return (
    <View style={styles.sectionHeading}>
      <Text accessibilityRole="header" style={styles.heading}>{title}</Text>
      {action && (
        <Button label={`${action} ${title}`} style={styles.headingAction}>
          <Text style={styles.link}>{action}</Text>
        </Button>
      )}
    </View>
  );
}

interface UnitStylesProps { unit: number; styles: Styles }

function AccountSection({ unit, styles }: UnitStylesProps) {
  return (
    <View style={styles.accounts}>
      <SectionHeading title="Your transaction accounts" action="See All" styles={styles} />
      <View style={styles.cards}>
        <Button label="See Portfolio" style={styles.portfolio}>
          <Image source={images.portfolioCurve} resizeMode="stretch" style={styles.cardArt} />
          <View style={styles.portfolioIcon}><WondrIcon name="chart-pie-outline" size={21 * unit} /></View>
          <Text style={styles.portfolioText}>{'See\nPortfolio'}</Text>
        </Button>
        <View style={styles.account}>
          <Image source={images.accountCurve} resizeMode="stretch" style={styles.cardArt} />
          <View style={styles.primary}><Text style={styles.primaryText}>Primary</Text></View>
          <Text style={styles.accountName}>TAPLUS PEGAWAI BNI</Text>
          <Text style={styles.accountNumber}>0000000042</Text>
          <Text style={styles.balanceCaption}>Available balance</Text>
          <View style={styles.balanceRow}>
            <Text style={styles.balance} accessibilityLabel="Balance hidden">Rp********</Text>
            <Button label="Show balance" style={styles.eye}><WondrIcon name="eye-outline" size={15 * unit} /></Button>
          </View>
        </View>
        <View style={styles.accountPeek} />
      </View>
      <View style={styles.accountDots}><CarouselDots count={4} unit={unit} /></View>
    </View>
  );
}

interface UnitStylesProps { unit: number; styles: Styles }

function PromoSection({ unit, styles }: UnitStylesProps) {
  return (
    <View style={styles.promoSection}>
      <SectionHeading title="Promos for you" action="See All" styles={styles} />
      <View style={styles.promoRow}>
        <Button label="Beli ST017, Cashback s.d Rp15 Juta" style={styles.promo}>
          <Image source={images.city} resizeMode="stretch" style={styles.promoArt} />
          <View style={styles.promoPartners}><PartnerMarks unit={unit * 0.92} /></View>
          <View style={styles.promoCopy}>
            <View style={styles.promoDate}><Text style={styles.primaryText}>6 Nov - 2 Des</Text></View>
            <Text style={styles.promoTitle}>{'Beli ST017,\nCashback s.d\nRp15 Juta'}</Text>
            <Text style={styles.caption}>ST017</Text>
          </View>
          <Text style={styles.promoLegal}>
            {'BNI berizin dan diawasi oleh Otoritas Jasa Keuangan & Bank Indonesia |\nBNI merupakan peserta penjaminan LPS | bni.co.id | BNI Call 1500046'}
          </Text>
        </Button>
        <View style={styles.promoPeek}><View style={styles.promoPeekChip} /></View>
      </View>
      <View style={styles.promoDots}><CarouselDots count={5} unit={unit} small /></View>
    </View>
  );
}

interface UnitStylesProps { unit: number; styles: Styles }

function TopUps({ unit, styles }: UnitStylesProps) {
  return (
    <View style={styles.topUps}>
      <SectionHeading title="Your top-ups" styles={styles} />
      <View style={styles.topUpCards}>
        <Button label="GoPay, balance Rp3.962" style={styles.wallet}>
          <View style={styles.walletArtwork}>
            <View style={styles.walletIcon}><WondrIcon name="wallet" size={24 * unit} color={colors.white} /></View>
          </View>
          <View style={styles.walletCopy}>
            <Text style={styles.heading}>GoPay</Text>
            <Text style={styles.caption}>Balance:</Text>
            <Text style={styles.heading}>Rp3.962</Text>
          </View>
        </Button>
        <View style={styles.linkWallet}>
          <Image source={images.linkAja} resizeMode="cover" style={styles.linkIcon} />
          <Text style={styles.linkCopy}>Top-up your <Text style={styles.linkStrong}>LinkAja</Text> here!</Text>
          <Button label="Link LinkAja" style={styles.linkPill}><Text style={styles.pointsText}>Link</Text></Button>
        </View>
      </View>
    </View>
  );
}

export default function HomeScreen({ onOpenCustomerCall, onLogout }: HomeScreenProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const insets = useSafeAreaInsets();
  const qrButtonHeight = 48 * unit;
  const qrButtonBottom = 24 * unit + insets.bottom;

  return (
    <View style={globalStyles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: 26 * unit + qrButtonHeight + qrButtonBottom }}
      >
        <DashboardHeader styles={styles} unit={unit} top={Math.max(58 * unit, insets.top + 25 * unit)}
          onOpenCustomerCall={onOpenCustomerCall} onLogout={onLogout} />
        <AccountSection styles={styles} unit={unit} />
        <View style={styles.picks}>
          <SectionHeading title="Your top picks" action="Edit" styles={styles} />
          <View style={styles.picksGrid}><ShortcutGrid items={shortcuts} /></View>
        </View>
        <PromoSection styles={styles} unit={unit} />
        <TopUps styles={styles} unit={unit} />
      </ScrollView>
      <Button label="QRIS" style={[styles.qrButton, { height: qrButtonHeight, bottom: qrButtonBottom }]}>
        <WondrIcon name="qris" size={33 * unit} color={colors.white} />
      </Button>
    </View>
  );
}
