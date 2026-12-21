import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import useScreenStyles from '../../hooks/useScreenStyles';
import { colors } from '../../theme/colors';
import { font } from '../../theme/fonts';
import type { IconName } from '../../types';
import IconTile from '../atoms/IconTile';

// Bottom-sheet step: optional status icon, centred title and text, optional body, a row of actions (Pengaturan Kartu).
const createStyles = (u: number) => StyleSheet.create({
  statusIcon: { alignSelf: 'center', marginBottom: 20 * u },
  title: { fontFamily: font.bold, fontSize: 22 * u, lineHeight: 28 * u, color: colors.ink, textAlign: 'center' },
  text: { fontFamily: font.regular, fontSize: 14 * u, lineHeight: 21 * u, color: colors.textSecondary, textAlign: 'center', marginTop: 8 * u },
  body: { marginTop: 24 * u, alignItems: 'center' },
  actions: { flexDirection: 'row', gap: 12 * u, marginTop: 28 * u },
});

const toneBackground = { warning: colors.peach, success: colors.lightTurquoise };

interface SheetMessageProps {
  title: string;
  message: string;
  icon?: IconName;
  /** Icon size in design units inside the 72 circle. */
  iconSize?: number;
  tone?: 'warning' | 'success';
  /** Between the text and the actions, for example a PIN input. */
  children?: ReactNode;
  actions: ReactNode;
}

export default function SheetMessage({ title, message, icon, iconSize = 36, tone = 'warning', children, actions }: SheetMessageProps) {
  const { styles } = useScreenStyles(createStyles);

  return (
    <>
      {icon ? <IconTile icon={icon} size={72} iconSize={iconSize} radius={36} background={toneBackground[tone]} style={styles.statusIcon} /> : null}
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.text}>{message}</Text>
      {children ? <View style={styles.body}>{children}</View> : null}
      <View style={styles.actions}>{actions}</View>
    </>
  );
}
