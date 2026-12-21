import { Modal, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PillButton } from '@/shared/components';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { colors } from '@/shared/theme/colors';
import { font } from '@/shared/theme/fonts';
import { noop } from '@/shared/utils/noop';
import { PRE_CALL_CONSENT } from '../consentText';

// Spacing follows FigCraft R03: 16 padding all round, 8 between title and body, 16 above the buttons.
const createStyles = (u: number) => StyleSheet.create({
  scrim: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.scrim, paddingHorizontal: 13 * u },
  card: { width: '100%', maxWidth: 454, alignSelf: 'center', backgroundColor: colors.white, borderRadius: 24 * u, padding: 16 * u },
  title: { fontFamily: font.bold, fontSize: 22 * u, lineHeight: 28 * u, color: colors.ink },
  body: { fontFamily: font.regular, fontSize: 12 * u, lineHeight: 16 * u, color: colors.ink, marginTop: 8 * u },
  actions: { marginTop: 16 * u, gap: 8 * u },
});

interface ConsentDialogProps {
  visible: boolean;
  title?: string;
  /** Consent copy shown as is: `PRE_CALL_CONSENT.body` before queueing, `consent_prompt.textBody` during a call. */
  text: string;
  onAccept: () => void;
  onDecline: () => void;
  /** Android back. Without it the dialog cannot be dismissed and the caller must answer. */
  onDismiss?: () => void;
}

/** Floating recording-consent dialog. */
export default function ConsentDialog({ visible, title = PRE_CALL_CONSENT.title, text, onAccept, onDecline, onDismiss }: ConsentDialogProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onDismiss ?? noop}>
      <View style={styles.scrim}>
        <View accessibilityViewIsModal style={[styles.card, { marginBottom: insets.bottom + 16 * unit }]}>
          <Text accessibilityRole="header" style={styles.title}>{title}</Text>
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
