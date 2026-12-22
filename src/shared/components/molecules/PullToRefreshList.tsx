import type { ReactNode } from 'react';
import { useRef, useState } from 'react';
import type { FlatListProps, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { Animated, FlatList, StyleSheet, useWindowDimensions, View } from 'react-native';
import useScreenStyles from '../../hooks/useScreenStyles';
import ProgressRing from '../atoms/ProgressRing';

/** Height of the space for the ring above the first item, and so the distance to pull. */
const PULL_HEIGHT = 64;
const RING_SIZE = 28;

const createStyles = (u: number) => StyleSheet.create({
  pull: { height: PULL_HEIGHT * u, alignItems: 'center', justifyContent: 'center' },
});

type ScrollEvent = NativeSyntheticEvent<NativeScrollEvent>;

interface PullToRefreshListProps<T> extends Omit<FlatListProps<T>, 'refreshing' | 'onRefresh' | 'refreshControl' | 'ListHeaderComponent'> {
  /** The ring turns until this settles. */
  onRefresh: () => Promise<unknown>;
  header?: ReactNode;
}

/**
 * List with a ring above the first item: it fills while pulling down, then turns until the new data is in.
 * The ring is part of the scrolled content. The list rests just below it, so pulling is scrolling up to it.
 */
export default function PullToRefreshList<T>({ onRefresh, header, contentContainerStyle, ...props }: PullToRefreshListProps<T>) {
  const { unit, styles } = useScreenStyles(createStyles);
  const { height: windowHeight } = useWindowDimensions();
  const rest = PULL_HEIGHT * unit;
  const list = useRef<FlatList<T>>(null);
  const scrollY = useRef(new Animated.Value(rest)).current;
  const offset = useRef(rest);
  const pulling = useRef(false);
  const hiding = useRef(false);
  const [refreshing, setRefreshing] = useState(false);
  const [listHeight, setListHeight] = useState(windowHeight);

  /** Scrolls the ring out of view, unless the list is already further down. */
  function hideRing() {
    // Android can report the end of this scroll too early. Starting it again then would never end.
    if (hiding.current || offset.current >= rest) return;
    hiding.current = true;
    list.current?.scrollToOffset({ offset: rest });
  }

  function refresh() {
    setRefreshing(true);
    void onRefresh().catch(() => undefined).finally(() => {
      setRefreshing(false);
      hideRing();
    });
  }

  function handleDragStart({ nativeEvent }: ScrollEvent) {
    hiding.current = false;
    // Scrolling back to the top from further down is not a pull.
    pulling.current = nativeEvent.contentOffset.y <= rest + 1;
  }

  function handleScrollEnd({ nativeEvent }: ScrollEvent) {
    offset.current = nativeEvent.contentOffset.y;
    const pulled = pulling.current && offset.current <= 1;
    pulling.current = false;
    if (refreshing) return;
    if (pulled) refresh();
    else hideRing();
  }

  return (
    <FlatList
      {...props}
      ref={list}
      onLayout={({ nativeEvent }) => setListHeight(nativeEvent.layout.height)}
      contentOffset={{ x: 0, y: rest }}
      // A short list must be able to scroll the ring out of view too.
      contentContainerStyle={[contentContainerStyle, { minHeight: listHeight + rest }]}
      onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: false })}
      scrollEventThrottle={16}
      onScrollBeginDrag={handleDragStart}
      onScrollEndDrag={handleScrollEnd}
      onMomentumScrollEnd={handleScrollEnd}
      ListHeaderComponent={
        <>
          <View style={styles.pull} accessible={refreshing} accessibilityLabel={refreshing ? 'Memperbarui…' : undefined}>
            <ProgressRing
              progress={scrollY.interpolate({ inputRange: [0, rest], outputRange: [1, 0], extrapolate: 'clamp' })}
              spinning={refreshing}
              size={RING_SIZE * unit}
            />
          </View>
          {header}
        </>
      }
    />
  );
}
