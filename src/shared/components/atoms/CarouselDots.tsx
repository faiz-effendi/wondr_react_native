import { View } from 'react-native';
import { colors } from '../../theme/colors';

interface CarouselDotsProps {
  count: number;
  unit: number;
  active?: number;
  small?: boolean;
}

export default function CarouselDots({ count, unit, active = 0, small = false }: CarouselDotsProps) {
  const size = (small ? 6 : 8) * unit;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ flexDirection: 'row', justifyContent: 'center', gap: 8 * unit }}
    >
      {Array.from({ length: count }, (_, index) => (
        <View
          key={index}
          style={{ height: size, width: size, borderRadius: size, backgroundColor: index === active ? colors.ink : colors.dotInactive }}
        />
      ))}
    </View>
  );
}
