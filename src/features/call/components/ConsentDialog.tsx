import { Modal, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PillButton from '@/shared/components/PillButton';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { colors } from '@/shared/theme/colors';
import { font } from '@/shared/theme/fonts';

const noop = () => {};

const createStyles = (u: number) => StyleSheet.create({
  scrim: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.scrim, paddingHorizontal: 13 * u },
  card: { width: '100%', maxWidth: 454, alignSelf: 'center', backgroundColor: colors.white, borderRadius: 24 * u, paddingTop: 24 * u, paddingHorizontal: 16 * u, paddingBottom: 16 * u },
  title: { fontFamily: font.bold, fontSize: 22 * u, lineHeight: 28 * u, color: colors.ink },
  body: { fontFamily: font.regular, fontSize: 16 * u, lineHeight: 22 * u, color: colors.ink, marginTop: 8 * u },
  actions: { marginTop: 24 * u, gap: 8 * u },
});

interface ConsentDialogProps {
  visible: boolean;
  /** `consent_prompt.textBody` from the server, shown as is. */
  text: string;
  onAccept: () => void;
  onDecline: () => void;
}

/** Floating recording-consent dialog. It cannot be dismissed: the caller must answer. */
export default function ConsentDialog({ visible, text, onAccept, onDecline }: ConsentDialogProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={noop}>
      <View style={styles.scrim}>
        <View accessibilityViewIsModal style={[styles.card, { marginBottom: insets.bottom + 16 * unit }]}>
          <Text accessibilityRole="header" style={styles.title}>Boleh kami rekam panggilan ini?</Text>
          <Text style={styles.body}>{text}</Text>
          <View style={styles.actions}>
            <PillButton label="Setuju" onPress={onAccept} />
            <PillButton label="Tolak" variant="secondary" onPress={onDecline} />
          </View>
        </View>
      </View>
    </Modal>
  );
}
