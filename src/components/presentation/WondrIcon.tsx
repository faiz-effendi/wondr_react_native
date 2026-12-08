import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Image, View } from 'react-native';
import { colors } from '../../constants/Colors';
import { images } from '../../constants/Images';
import type { ArtworkIconName, IconName } from '../../types';

interface QrisProps {
  size: number;
  color: string;
}

interface WondrIconProps {
  name: IconName;
  size: number;
  color?: string;
}

function Qris({ size, color }: QrisProps) {
  return <Image resizeMode="contain" source={images.qris} style={{ width: size, height: size * 0.4, tintColor: color }} />;
}

function isArtworkIcon(name: IconName): name is ArtworkIconName {
  return name in images.icons;
}

export default function WondrIcon({ name, size, color = colors.ink }: WondrIconProps) {
  if (isArtworkIcon(name)) {
    return <Image resizeMode="contain" source={images.icons[name]} style={{ width: size, height: size }} />;
  }

  if (name === 'tapcash') {
    return <Image resizeMode="contain" source={images.tapcash} style={{ width: size * 1.78, height: size }} />;
  }

  if (name === 'qris') return <Qris size={size} color={color} />;

  if (name === 'qris-scan') {
    return (
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <MaterialCommunityIcons name="scan-helper" size={size} color={color} style={{ position: 'absolute' }} />
        <Qris size={size * 0.82} color={color} />
      </View>
    );
  }

  return <MaterialCommunityIcons name={name} size={size} color={color} />;
}
