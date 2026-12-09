import { StyleSheet } from 'react-native';
import { colors } from './colors';
import { font } from './fonts';

export const globalStyles = StyleSheet.create({
  screen: { flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center', backgroundColor: colors.white },
  text: { color: colors.ink, fontFamily: font.regular },
});
