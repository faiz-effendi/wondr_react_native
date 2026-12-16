import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ScreenHeader from '@/shared/components/ScreenHeader';
import StatusCard from '@/shared/components/StatusCard';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { globalStyles } from '@/shared/theme/globalStyles';
import EntryList from '../../components/EntryList';
import { portfolio } from '../../data';
import { createStyles } from './styles';

interface PortfolioScreenProps {
  onBack: () => void;
}

/** Portfolio (FigCraft 03b): total assets, how they are split, and the products behind them. */
export default function PortfolioScreen({ onBack }: PortfolioScreenProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const insets = useSafeAreaInsets();

  return (
    <View style={[globalStyles.screen, { paddingTop: insets.top + 4 * unit }]}>
      <ScreenHeader title="Portofolio" onBack={onBack} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 * unit }]}>
        <StatusCard label="Total aset" value={portfolio.total} icon="chart-pie-outline" />

        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.heading}>Komposisi aset</Text>
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.bar}>
            {portfolio.composition.map(part => <View key={part.label} style={{ flex: part.percent, backgroundColor: part.color }} />)}
          </View>
          <View style={styles.legend}>
            {portfolio.composition.map(part => (
              <View key={part.label} accessible accessibilityLabel={`${part.label}, ${part.percent} persen, ${part.amount}`} style={styles.legendRow}>
                <View style={[styles.dot, { backgroundColor: part.color }]} />
                <Text style={styles.legendLabel}>{`${part.label} · ${part.percent}%`}</Text>
                <Text style={styles.legendAmount}>{part.amount}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.heading}>Produk kamu</Text>
          <EntryList entries={portfolio.products} />
        </View>
      </ScrollView>
    </View>
  );
}
