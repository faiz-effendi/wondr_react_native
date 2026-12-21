import { StyleSheet, Text, View } from 'react-native';
import useScreenStyles from '../../hooks/useScreenStyles';
import { colors } from '../../theme/colors';
import { font } from '../../theme/fonts';
import type { IconName } from '../../types';
import Button from '../atoms/Button';
import WondrIcon from '../atoms/WondrIcon';

// Icon over a small caption (Home header: Notifications, Receipt, Help).
const createStyles = (u: number) => StyleSheet.create({
  button: { alignItems: 'center', justifyContent: 'center', gap: u, minHeight: 44 * u, width: 58 * u },
  icon: { width: 24 * u, height: 24 * u, alignItems: 'center', justifyContent: 'center' },
  dot: {
    position: 'absolute',
    top: 0,
    right: -4.5 * u,
    backgroundColor: colors.orange,
    width: 10 * u,
    height: 10 * u,
    borderRadius: 5 * u,
  },
  caption: { color: colors.ink, fontFamily: font.regular, fontSize: 10 * u, lineHeight: 12.4 * u },
});

interface IconLabelButtonProps {
  icon: IconName;
  label: string;
  /** In design units, inside a 24 x 24 box. */
  iconSize?: number;
  /** Orange dot at the icon's top right (unread). */
  badge?: boolean;
  /** false: the icon sits straight in the button, without the 24 x 24 box (Help). */
  boxed?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
}

export default function IconLabelButton({ icon, label, iconSize = 22, badge = false, boxed = true, onPress, accessibilityLabel }: IconLabelButtonProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  return (
    <Button label={accessibilityLabel ?? label} onPress={onPress} style={styles.button}>
      {boxed ? (
        <View style={styles.icon}>
          <WondrIcon name={icon} size={iconSize * unit} />
          {badge ? <View style={styles.dot} /> : null}
        </View>
      ) : (
        <WondrIcon name={icon} size={iconSize * unit} />
      )}
      <Text style={styles.caption}>{label}</Text>
    </Button>
  );
}
