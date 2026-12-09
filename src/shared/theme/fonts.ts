import type { FontSource } from 'expo-font';

export const font = {
  regular: 'WondrRegular',
  demi: 'WondrDemi',
  bold: 'WondrBold',
} as const;

export const fontAssets: Record<string, FontSource> = {
  [font.regular]: require('../../assets/fonts/TT-Interphases-Regular.ttf') as FontSource,
  [font.demi]: require('../../assets/fonts/TT-Interphases-DemiBold.ttf') as FontSource,
  [font.bold]: require('../../assets/fonts/TT-Interphases-Bold.ttf') as FontSource,
};
