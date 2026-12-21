import { StyleSheet, View } from 'react-native';
import { Card, Divider, InfoRow } from '@/shared/components';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { colors } from '@/shared/theme/colors';
import { font } from '@/shared/theme/fonts';
import { cardInfo } from '../cardInfo';

const createStyles = (u: number) => StyleSheet.create({
  info: { marginHorizontal: 24 * u, marginTop: 16 * u, borderWidth: 1, borderColor: colors.divider, borderRadius: 22 * u, paddingHorizontal: 16 * u, backgroundColor: colors.white },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14 * u, gap: 12 * u },
  // InfoRow defaults to 22 line height; these rows have none.
  infoLabel: { fontFamily: font.regular, fontSize: 12 * u, lineHeight: undefined, color: colors.textSecondary },
  infoValue: { flexShrink: 1, fontFamily: font.demi, fontSize: 13 * u, lineHeight: undefined, textAlign: 'right' },
});

/** Linked account, daily limit and status of the card. */
export default function CardInfoPanel({ blocked }: { blocked: boolean }) {
  const { styles } = useScreenStyles(createStyles);
  const rows = [
    { label: 'Rekening', value: `${cardInfo.account} · ${cardInfo.accountNumber}` },
    { label: 'Limit tarik tunai harian', value: cardInfo.dailyLimit },
    { label: 'Status', value: blocked ? 'Diblokir' : 'Aktif', danger: blocked },
  ];

  return (
    <Card radius="panel" borderColor={colors.divider} style={styles.info}>
      {rows.map(({ label, value, danger }, index) => (
        <View key={label}>
          {index > 0 && <Divider />}
          <InfoRow
            label={label}
            value={value}
            tone={danger ? 'danger' : 'default'}
            style={styles.infoRow}
            labelStyle={styles.infoLabel}
            valueStyle={styles.infoValue}
          />
        </View>
      ))}
    </Card>
  );
}
