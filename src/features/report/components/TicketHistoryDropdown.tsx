import type { StyleProp, ViewStyle } from 'react-native';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AppText, Button, Card, InlineAlert, ListRow, StatusDot, WondrIcon } from '@/shared/components';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { colors } from '@/shared/theme/colors';
import { font } from '@/shared/theme/fonts';
import { statusColors, statusLabels } from '../reportPresentation';
import type { SavedTicket } from '../ticketHistoryApi';

const ROW_HEIGHT = 60;
/** With more numbers, half of the next row shows that the list scrolls. */
const VISIBLE_ROWS = 3;

const createStyles = (u: number) => StyleSheet.create({
  box: { paddingTop: 12 * u, paddingBottom: 6 * u, boxShadow: `0 ${8 * u}px ${24 * u}px rgba(17, 17, 17, 0.16)` },
  title: { paddingHorizontal: 20 * u, paddingBottom: 2 * u, fontFamily: font.demi },
  scrollingList: { maxHeight: (VISIBLE_ROWS + 0.5) * ROW_HEIGHT * u },
  row: { flexDirection: 'row', alignItems: 'center', paddingRight: 4 * u },
  removing: { opacity: 0.45 },
  ticket: { flex: 1, minHeight: ROW_HEIGHT * u, paddingVertical: 0, paddingLeft: 20 * u },
  ticketText: { gap: 4 * u },
  remove: { width: 48 * u, height: 48 * u, alignItems: 'center', justifyContent: 'center' },
  error: { paddingHorizontal: 20 * u, paddingVertical: 6 * u },
});

interface TicketHistoryDropdownProps {
  tickets: SavedTicket[];
  /** The number that is being removed: dimmed, and it takes no input. */
  removing: string | null;
  removeFailed: boolean;
  onSelect: (ticketNumber: string) => void;
  onRemove: (ticketNumber: string) => void;
  /** Position under the field. */
  style?: StyleProp<ViewStyle>;
}

/** Floating list of report numbers this device checked before (FigCraft T01a). */
export default function TicketHistoryDropdown({ tickets, removing, removeFailed, onSelect, onRemove, style }: TicketHistoryDropdownProps) {
  const { unit, styles } = useScreenStyles(createStyles);

  return (
    <Card borderColor={colors.line} style={[styles.box, style]}>
      <AppText variant="note" color={colors.textSecondary} style={styles.title}>Nomor tersimpan</AppText>
      <ScrollView
        nestedScrollEnabled
        keyboardShouldPersistTaps="handled"
        // The keyboard can cover the last rows, and the screen does not shrink for it.
        keyboardDismissMode="on-drag"
        style={tickets.length > VISIBLE_ROWS && styles.scrollingList}
      >
        {tickets.map(({ ticketNumber, status }) => (
          <View
            key={ticketNumber}
            pointerEvents={ticketNumber === removing ? 'none' : 'auto'}
            style={[styles.row, ticketNumber === removing && styles.removing]}
          >
            <ListRow
              title={ticketNumber}
              description={<StatusDot color={statusColors[status]} label={statusLabels[status]} />}
              trailing={null}
              accessibilityLabel={`Pakai nomor ${ticketNumber}, status ${statusLabels[status]}`}
              onPress={() => onSelect(ticketNumber)}
              style={styles.ticket}
              copyStyle={styles.ticketText}
            />
            <Button label={`Hapus nomor ${ticketNumber}`} onPress={() => onRemove(ticketNumber)} style={styles.remove}>
              <WondrIcon name="close" size={18 * unit} color={colors.textSecondary} />
            </Button>
          </View>
        ))}
      </ScrollView>
      {removeFailed ? <InlineAlert message="Nomor belum bisa dihapus. Coba lagi." style={styles.error} /> : null}
    </Card>
  );
}
