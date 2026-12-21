import type { TextStyle } from 'react-native';
import { font } from './fonts';

/** Type scale at the 360-wide design size. Each entry already exists in the screens' styles. */
export const typeScale = {
  display: { fontFamily: font.bold, fontSize: 26, lineHeight: 36 }, // large header (Bantuan, Pengaturan Kartu)
  headline: { fontFamily: font.bold, fontSize: 24, lineHeight: 32 }, // ScreenHeader
  title: { fontFamily: font.bold, fontSize: 22, lineHeight: 28 }, // dialog and sheet titles
  section: { fontFamily: font.bold, fontSize: 20, lineHeight: 25 }, // section headings
  subtitle: { fontFamily: font.bold, fontSize: 16, lineHeight: 20 },
  label: { fontFamily: font.demi, fontSize: 15, lineHeight: 20 }, // row titles
  body: { fontFamily: font.regular, fontSize: 15, lineHeight: 22 },
  bodySmall: { fontFamily: font.regular, fontSize: 14, lineHeight: 21 },
  note: { fontFamily: font.regular, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: font.regular, fontSize: 12, lineHeight: 15 }, // row descriptions
} as const;

export type TypeVariant = keyof typeof typeScale;

/** The variant scaled by `u`, ready to spread into a StyleSheet entry. */
export function scaledType(variant: TypeVariant, u: number): TextStyle {
  const { fontFamily, fontSize, lineHeight } = typeScale[variant];
  return { fontFamily, fontSize: fontSize * u, lineHeight: lineHeight * u };
}
