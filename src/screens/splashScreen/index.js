import { Image, Text, View } from 'react-native';
import Brand from '../../components/presentation/Brand';
import { images } from '../../constants/Images';
import useScreenStyles from '../../hooks/useScreenStyles';
import { globalStyles } from '../../styles/GlobalStyle';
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
