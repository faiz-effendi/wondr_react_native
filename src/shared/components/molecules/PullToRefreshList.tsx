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
  ringSpace: { height: PULL_HEIGHT * u, alignItems: 'center', justifyContent: 'center' },
});

type ScrollEvent = NativeSyntheticEvent<NativeScrollEvent>;

interface PullToRefreshListProps<T> extends Omit<FlatListProps<T>, 'refreshing' | 'onRefresh' | 'refreshControl' | 'ListHeaderComponent'> {
  /** The ring turns until this settles. */
  onRefresh: () => Promise<unknown>;
  header?: ReactNode;
}

/**
 * List with a ring above the first item: it fills while pulling down, then turns until the new data is in.
 *
 * The ring has a space at the top of the scrolled content, and the list rests just below it: pulling is scrolling up
 * into that space. It is only there while the list rests at the first item. Further down it is taken out, so scrolling
 * back up stops at the first item.
 */
export default function PullToRefreshList<T>({ onRefresh, header, contentContainerStyle, ...props }: PullToRefreshListProps<T>) {
  const { unit, styles } = useScreenStyles(createStyles);
  const { height: windowHeight } = useWindowDimensions();
  const ringHeight = PULL_HEIGHT * unit;
  const list = useRef<FlatList<T>>(null);
  const scrollY = useRef(new Animated.Value(ringHeight)).current;
  /** Where the list last stopped, from the first item. Negative while the ring is in view. */
  const position = useRef(0);
  const hiding = useRef(false);
  const [refreshing, setRefreshing] = useState(false);
  const [listHeight, setListHeight] = useState(windowHeight);
  // The space and the scroll offset change together, so the items stay where they are on the screen.
  const [{ hasRing, startY }, setLayout] = useState({ hasRing: true, startY: ringHeight });
  const topSpace = hasRing ? ringHeight : 0;

  function hideRing() {
    // Android can report the end of this scroll too early. Starting it again then would never end.
    if (hiding.current || position.current >= 0) return;
    hiding.current = true;
    list.current?.scrollToOffset({ offset: ringHeight });
  }

  function removeRingBelowTop(y: number) {
    if (hasRing && y > ringHeight + 1) setLayout({ hasRing: false, startY: y - ringHeight });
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
    removeRingBelowTop(nativeEvent.contentOffset.y);
  }

  function handleDragEnd({ nativeEvent }: ScrollEvent) {
    const { y } = nativeEvent.contentOffset;
    position.current = y - topSpace;
    if (refreshing) return;
    if (hasRing && y <= 1) refresh();
    else hideRing();
  }

  function handleMomentumEnd({ nativeEvent }: ScrollEvent) {
    const { y } = nativeEvent.contentOffset;
    position.current = y - topSpace;
    if (!refreshing) hideRing();
    if (!hasRing && y <= 0) setLayout({ hasRing: true, startY: ringHeight });
    else removeRingBelowTop(y);
  }

  return (
    <FlatList
      {...props}
      ref={list}
      onLayout={({ nativeEvent }) => setListHeight(nativeEvent.layout.height)}
      contentOffset={{ x: 0, y: startY }}
      // A short list must be able to scroll the ring out of view too.
      contentContainerStyle={[contentContainerStyle, { minHeight: listHeight + topSpace }]}
      onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: false })}
      scrollEventThrottle={16}
      onScrollBeginDrag={handleDragStart}
      onScrollEndDrag={handleDragEnd}
      onMomentumScrollEnd={handleMomentumEnd}
      ListHeaderComponent={
        <>
          {hasRing && (
            // Always a native view. Otherwise it only becomes one when `accessible` turns on, and moving the ring into it
            // crashes Android when the screen closes in the same frame (a session that is refused at once).
            <View
              collapsable={false}
              style={styles.ringSpace}
              accessible={refreshing}
              accessibilityLabel={refreshing ? 'Memperbarui…' : undefined}
            >
              <ProgressRing
                progress={scrollY.interpolate({ inputRange: [0, ringHeight], outputRange: [1, 0], extrapolate: 'clamp' })}
                spinning={refreshing}
                size={RING_SIZE * unit}
              />
            </View>
          )}
          {header}
        </>
      }
    />
  );
}
