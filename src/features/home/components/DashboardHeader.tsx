import { Image, StyleSheet, Text, View } from 'react-native';
import { AppText, Brand, Button, IconLabelButton, SegmentedControl, WondrIcon } from '@/shared/components';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { colors } from '@/shared/theme/colors';
import { font } from '@/shared/theme/fonts';
import { images } from '@/shared/theme/images';

const createStyles = (u: number) => StyleSheet.create({
  header: { backgroundColor: colors.grey, paddingHorizontal: 24 * u, paddingBottom: 16 * u },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerActions: { flexDirection: 'row', gap: 8 * u },
  pill: {
    height: 28 * u,
    borderRadius: 16 * u,
    borderWidth: u,
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  points: { width: 79 * u, borderWidth: 0, gap: 5 * u },
  logout: { width: 40 * u, borderColor: colors.line },
  pointsText: { color: colors.ink, fontFamily: font.demi, fontSize: 12 * u },
  // The ornament gets the pill's exact size (the PNG is 3x art without an @3x suffix).
  pointsArt: { position: 'absolute', top: 0, left: 0, width: 79 * u, height: 28 * u },
  profileRow: { marginTop: 18 * u, minHeight: 42 * u, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 5 * u, minHeight: 42 * u },
  profileActions: { flexDirection: 'row' },
});

interface DashboardHeaderProps {
  /** Top padding: the status bar inset plus the header's own space. */
  top: number;
  onOpenHelp: () => void;
  onLogout: () => void;
}

/** Grey dashboard header: brand, Points and Log out, greeting, quick icons and the Insights / Transactions / Growth switch. */
export default function DashboardHeader({ top, onOpenHelp, onLogout }: DashboardHeaderProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  return (
    <View style={[styles.header, { paddingTop: top }]}>
      <View style={styles.headerRow}>
        <Brand width={87 * unit} />
        <View style={styles.headerActions}>
          <Button label="Points" style={[styles.pill, styles.points]}>
            <Image source={images.pointsOutline} resizeMode="stretch" style={styles.pointsArt} />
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
          <AppText variant="subtitle">Hai!</AppText>
        </Button>
        <View style={styles.profileActions}>
          <IconLabelButton icon="bell-outline" label="Notifications" badge />
          <IconLabelButton icon="receipt-text-outline" label="Receipt" />
          <IconLabelButton icon="headset" label="Help" iconSize={24} boxed={false} onPress={onOpenHelp} />
        </View>
      </View>
      <SegmentedControl options={['Insights', 'Transactions', 'Growth']} value="Transactions" />
    </View>
  );
}
