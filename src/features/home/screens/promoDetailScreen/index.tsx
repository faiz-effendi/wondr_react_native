import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PillButton from '@/shared/components/PillButton';
import ScreenHeader from '@/shared/components/ScreenHeader';
import WondrIcon from '@/shared/components/WondrIcon';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { colors } from '@/shared/theme/colors';
import { globalStyles } from '@/shared/theme/globalStyles';
import PromoCard from '../../components/PromoCard';
import { promos } from '../../data';
import { createStyles } from './styles';

interface PromoDetailScreenProps {
  promoId: string;
  onBack: () => void;
}

/** Promo detail (FigCraft 03c–03g): the banner, what the promo is and its terms. "Gunakan promo" returns to the dashboard. */
export default function PromoDetailScreen({ promoId, onBack }: PromoDetailScreenProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const insets = useSafeAreaInsets();
  const promo = promos.find(item => item.id === promoId) ?? promos[0];
  if (!promo) return null;

  return (
    <View style={[globalStyles.screen, { paddingTop: insets.top + 4 * unit }]}>
      <ScreenHeader title="Detail promo" onBack={onBack} />
      <ScrollView showsVerticalScrollIndicator={false} style={styles.scroll} contentContainerStyle={styles.content}>
        <View style={styles.banner}><PromoCard promo={promo} /></View>
        <Text accessibilityRole="header" style={styles.title}>{promo.fullTitle}</Text>
        <View style={styles.period}>
          <WondrIcon name="calendar-blank-outline" size={18 * unit} color={colors.textSecondary} />
          <Text style={styles.periodText}>{`Periode: ${promo.period}`}</Text>
        </View>
        <Text accessibilityRole="header" style={styles.heading}>Tentang promo</Text>
        <Text style={styles.body}>{promo.about}</Text>
        <Text accessibilityRole="header" style={styles.heading}>Syarat & ketentuan</Text>
        <View style={styles.terms}>
          {promo.terms.map((term, index) => (
            <View key={term} style={styles.term}>
              <Text style={styles.termNumber}>{`${index + 1}.`}</Text>
              <Text style={styles.termText}>{term}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 * unit }]}>
        <PillButton label="Gunakan promo" onPress={onBack} />
      </View>
    </View>
  );
}
