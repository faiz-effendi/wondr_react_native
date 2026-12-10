import type { ImageSourcePropType } from 'react-native';
import { Image } from 'react-native';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { images } from '@/shared/theme/images';

/** `queue` is animated (GIF; Android needs `expo.gif.enabled=true`, which this project has). */
export type CallIllustrationVariant = 'default' | 'queue' | 'busy' | 'failed';

const sources: Record<CallIllustrationVariant, ImageSourcePropType> = {
  default: images.callIllustration,
  queue: images.queueAnimation,
  busy: images.callIllustrationBusy,
  failed: images.callIllustrationFailed,
};

// 20% larger than the FigCraft frame (200x167); same 1.2 aspect as the exported art.
const createStyles = (u: number) => ({ image: { width: 240 * u, height: 200 * u } });

interface CallIllustrationProps {
  variant?: CallIllustrationVariant;
}

/** The CS-on-the-phone illustration (exported from the FigCraft component Redesain/Ilustrasi). */
export default function CallIllustration({ variant = 'default' }: CallIllustrationProps) {
  const { styles } = useScreenStyles(createStyles);
  return <Image source={sources[variant]} style={styles.image} resizeMode="contain" accessible={false} />;
}
