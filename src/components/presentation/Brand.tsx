import { Image } from 'react-native';
import { images } from '../../constants/Images';

interface BrandProps {
  light?: boolean;
  width: number;
}

export default function Brand({ light = false, width }: BrandProps) {
  return (
    <Image
      accessible
      accessibilityLabel="wondr by BNI"
      resizeMode="contain"
      source={light ? images.logoWhite : images.logo}
      style={{ width, height: width * 0.32 }}
    />
  );
}
