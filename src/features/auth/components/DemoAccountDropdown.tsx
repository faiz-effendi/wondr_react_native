import type { StyleProp, ViewStyle } from 'react-native';
import { StyleSheet } from 'react-native';
import { AppText, Card, ListRow } from '@/shared/components';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { colors } from '@/shared/theme/colors';
import { font } from '@/shared/theme/fonts';
import { DEMO_PHONES } from '../demoAccounts';

const createStyles = (u: number) => StyleSheet.create({
  box: { paddingTop: 12 * u, paddingBottom: 6 * u, boxShadow: `0 ${8 * u}px ${24 * u}px rgba(17, 17, 17, 0.16)` },
  title: { paddingHorizontal: 20 * u, paddingBottom: 2 * u, fontFamily: font.demi },
  row: { minHeight: 52 * u, paddingVertical: 0, paddingHorizontal: 20 * u },
});

interface DemoAccountDropdownProps {
  onSelect: (phone: string) => void;
  /** Position under the field. */
  style?: StyleProp<ViewStyle>;
}

/** Floating list of the demo accounts, with the look of the saved report numbers (TicketHistoryDropdown). */
export default function DemoAccountDropdown({ onSelect, style }: DemoAccountDropdownProps) {
  const { styles } = useScreenStyles(createStyles);

  return (
    <Card borderColor={colors.line} style={[styles.box, style]}>
      <AppText variant="note" color={colors.textSecondary} style={styles.title}>Akun demo</AppText>
      {DEMO_PHONES.map(phone => (
        <ListRow
          key={phone}
          title={phone}
          trailing={null}
          accessibilityLabel={`Pakai nomor ${phone}`}
          onPress={() => onSelect(phone)}
          style={styles.row}
        />
      ))}
    </Card>
  );
}
