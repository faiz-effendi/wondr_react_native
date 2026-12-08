import { Image, View } from 'react-native';
import { images } from '../../constants/Images';

interface PartnerMarksProps {
  unit: number;
  light?: boolean;
}

export default function PartnerMarks({ unit, light = false }: PartnerMarksProps) {
  return (
    <View accessible accessibilityLabel="Danantara Indonesia dan BNI"
      style={{ flexDirection: 'row', alignItems: 'center', gap: 7 * unit }}>
      <Image source={light ? images.danantaraWhite : images.danantara} resizeMode="contain"
        style={{ width: 43 * unit, height: 14 * unit }} />
      <Image source={light ? images.bniWhite : images.bni} resizeMode="contain"
        style={{ width: 41 * unit, height: 14.5 * unit }} />
    </View>
  );
}
