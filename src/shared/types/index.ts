import type { ComponentProps } from 'react';
import type MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { images } from '../theme/images';

export type CardStatus = 'active' | 'blocked';
/** Why the user opened Card Settings from the Support screen. */
export type CardIntent = 'block' | 'changePin';

/** Glyph names accepted by MaterialCommunityIcons. */
export type MciGlyphName = ComponentProps<typeof MaterialCommunityIcons>['name'];
/** Names drawn with a PNG from `images.icons` (includes 'pay-and-buy'). */
export type ArtworkIconName = keyof typeof images.icons;
/** Names that WondrIcon renders with a custom branch. */
export type CustomIconName = 'tapcash' | 'qris' | 'qris-scan';
export type IconName = MciGlyphName | ArtworkIconName | CustomIconName;

/** Item of a shortcut grid / complaint list. */
export interface Shortcut {
  label: string;
  icon: IconName;
  color?: string;
  intent?: CardIntent;
  onPress?: () => void;
}
