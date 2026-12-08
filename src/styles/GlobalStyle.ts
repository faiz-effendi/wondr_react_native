import { StyleSheet } from 'react-native';
import { colors } from '../constants/Colors';
import { font } from '../constants/Fonts';

export const globalStyles = StyleSheet.create({
  screen: { flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center', backgroundColor: colors.white },
  text: { color: colors.ink, fontFamily: font.regular },
});
