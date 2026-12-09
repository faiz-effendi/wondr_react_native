import { Image, Text, View } from 'react-native';
import Brand from '@/shared/components/Brand';
import { images } from '@/shared/theme/images';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { globalStyles } from '@/shared/theme/globalStyles';
import { createStyles } from './styles';

export default function SplashScreen() {
  const { unit, styles } = useScreenStyles(createStyles);

  return (
    <View accessibilityLabel="Memuat wondr by BNI" style={[globalStyles.screen, styles.screen]}>
      <Image resizeMode="stretch" source={images.splash} style={styles.background} />
      <View style={styles.brand}><Brand light width={212 * unit} /></View>
      <Text style={[globalStyles.text, styles.footer]}>
        PT Bank Negara Indonesia (Persero) Tbk is licensed and supervised by the Financial Services Authority (OJK) &amp; Bank Indonesia (BI), and is a member of the Indonesia Deposit Insurance Corporation (LPS).
      </Text>
    </View>
  );
}
