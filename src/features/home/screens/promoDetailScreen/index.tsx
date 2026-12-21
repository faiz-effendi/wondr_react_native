import { Text, View } from 'react-native';
import { PillButton, ScreenFooter, ScreenTemplate, WondrIcon } from '@/shared/components';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { colors } from '@/shared/theme/colors';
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
  const promo = promos.find(item => item.id === promoId) ?? promos[0];
  if (!promo) return null;

  return (
    <ScreenTemplate
      title="Detail promo"
      onBack={onBack}
      scrollProps={{ showsVerticalScrollIndicator: false, style: styles.scroll }}
      contentContainerStyle={styles.content}
      footer={<ScreenFooter><PillButton label="Gunakan promo" onPress={onBack} /></ScreenFooter>}
    >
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
    </ScreenTemplate>
  );
}
