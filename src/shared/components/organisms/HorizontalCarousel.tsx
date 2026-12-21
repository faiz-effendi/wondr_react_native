import { Children, useState } from 'react';
import type { ReactNode } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { ScrollView, View } from 'react-native';
import CarouselDots from '../atoms/CarouselDots';

interface HorizontalCarouselProps {
  children: ReactNode;
  /** Width of each item, in points (already scaled). Used to snap and to find the active item. */
  itemWidths: number[];
  gap: number;
  padding: number;
  unit: number;
  /** Space between the row and its dots. */
  dotsGap: number;
  smallDots?: boolean;
}

/** Swipeable row that snaps to each item and drives a dot indicator below it. */
export default function HorizontalCarousel({ children, itemWidths, gap, padding, unit, dotsGap, smallDots = false }: HorizontalCarouselProps) {
  const [active, setActive] = useState(0);
  const offsets = itemWidths.map((_, index) => itemWidths.slice(0, index).reduce((sum, width) => sum + width + gap, 0));

  function handleScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const x = event.nativeEvent.contentOffset.x;
    let nearest = 0;
    offsets.forEach((offset, index) => {
      if (Math.abs(offset - x) < Math.abs((offsets[nearest] ?? 0) - x)) nearest = index;
    });
    // Close to the end the last items cannot reach offset 0, so the last dot wins there.
    const { contentSize, layoutMeasurement } = event.nativeEvent;
    if (x + layoutMeasurement.width >= contentSize.width - 2 * unit) nearest = offsets.length - 1;
    setActive(current => (current === nearest ? current : nearest));
  }

  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToOffsets={offsets}
        snapToEnd
        onScroll={handleScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingHorizontal: padding, gap }}
      >
        {Children.toArray(children)}
      </ScrollView>
      <View style={{ marginTop: dotsGap }}>
        <CarouselDots count={itemWidths.length} unit={unit} active={active} small={smallDots} />
      </View>
    </>
  );
}
