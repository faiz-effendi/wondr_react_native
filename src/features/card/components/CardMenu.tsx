import type { CardIntent } from '@/shared/types';
import { StyleSheet, Text, View } from 'react-native';
import { Divider } from '@/shared/components';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { colors } from '@/shared/theme/colors';
import { font } from '@/shared/theme/fonts';
import type { CardFlow } from '../types';
import MenuRow from './MenuRow';

const createStyles = (u: number) => StyleSheet.create({
  sectionTitle: { fontFamily: font.bold, fontSize: 20 * u, color: colors.ink, marginTop: 32 * u, paddingHorizontal: 24 * u },
  menu: { marginHorizontal: 24 * u, marginTop: 16 * u, borderWidth: 1, borderColor: colors.divider, borderRadius: 22 * u, backgroundColor: colors.white, overflow: 'hidden' },
});

interface CardMenuProps {
  blocked: boolean;
  /** The row to glow once, when the screen was opened for it (from Bantuan). */
  highlight: CardIntent | null;
  onOpenFlow: (flow: CardFlow) => void;
}

/** "Kelola kartu": change PIN and block / unblock. */
export default function CardMenu({ blocked, highlight, onOpenFlow }: CardMenuProps) {
  const { styles } = useScreenStyles(createStyles);
  return (
    <>
      <Text accessibilityRole="header" style={styles.sectionTitle}>Kelola kartu</Text>
      <View style={styles.menu}>
        <MenuRow
          icon="lock-reset"
          iconColor={colors.violet}
          title="Ganti PIN Kartu"
          description={blocked ? 'Kartu terblokir tidak bisa ganti PIN' : 'Ubah PIN 6 digit'}
          disabled={blocked}
          highlighted={highlight === 'changePin' && !blocked}
          onPress={() => onOpenFlow('changePin')}
        />
        <Divider />
        <MenuRow
          icon={blocked ? 'credit-card-check-outline' : 'credit-card-lock-outline'}
          iconColor={colors.turquoise}
          title={blocked ? 'Buka Blokir Kartu' : 'Blokir Kartu'}
          description={blocked ? 'Aktifkan kembali kartu kamu' : 'Blokir sementara kartu'}
          highlighted={highlight === 'block' && !blocked}
          onPress={() => onOpenFlow(blocked ? 'unblock' : 'block')}
        />
      </View>
    </>
  );
}
