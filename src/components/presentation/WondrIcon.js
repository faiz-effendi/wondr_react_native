import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Image, View } from 'react-native';
import { colors } from '../../constants/Colors';
import { images } from '../../constants/Images';

function Qris({ size, color }) {
  return <Image resizeMode="contain" source={images.qris} style={{ width: size, height: size * 0.4, tintColor: color }} />;
}

export default function WondrIcon({ name, size, color = colors.ink }) {
  const artwork = images.icons[name];
  if (artwork) {
    return <Image resizeMode="contain" source={artwork} style={{ width: size, height: size }} />;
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
