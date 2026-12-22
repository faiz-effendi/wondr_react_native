import type { ComponentRef } from 'react';
import { useRef, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Card, IconTile, InlineAlert, ScreenTemplate, SearchField, SnapSheet } from '@/shared/components';
import useAndroidBack from '@/shared/hooks/useAndroidBack';
import useKeyboardOverlap from '@/shared/hooks/useKeyboardOverlap';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import useTimeout from '@/shared/hooks/useTimeout';
import { colors } from '@/shared/theme/colors';
import { branches } from '../../branches';
import { nearestFirst, searchBranches } from '../../branchSearch';
import BranchDetail from '../../components/BranchDetail';
import BranchList from '../../components/BranchList';
import BranchMap from '../../components/BranchMap';
import type { MapView } from '../../components/BranchMap';
import useUserLocation from '../../hooks/useUserLocation';
import { createStyles } from './styles';

// Card heights in design units (FigCraft 03h): search only, search with two rows, and full.
const SEARCH_HEIGHT = 104;
const START_HEIGHT = 277;
const FULL_HEIGHT = 472;
/** The part of the map above the full card, where the map licence stays readable. */
const MAP_MARGIN = 48;
/** Handle above and space below the branch detail. */
const DETAIL_PADDING = 32 + 22;

/** The middle card height. The card goes there when the screen opens, and when a branch is opened or closed. */
const START_LEVEL = 1;

/** From further away than this, showing the user would zoom out until the branches are one dot. */
const NEARBY_KM = 20;
/** How long the message about a missing location stays. */
const NOTICE_MS = 5_000;

interface NearestBranchScreenProps {
  onBack: () => void;
}

/** Map of the BNI branches with a search card (FigCraft 03h). */
export default function NearestBranchScreen({ onBack }: NearestBranchScreenProps) {
  const { unit, height: windowHeight, styles } = useScreenStyles(createStyles);
  const insets = useSafeAreaInsets();
  const body = useRef<ComponentRef<typeof View>>(null);
  const [bodyHeight, setBodyHeight] = useState(windowHeight - 90 * unit);
  const [detailHeight, setDetailHeight] = useState(220 * unit);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [level, setLevel] = useState(START_LEVEL);
  const [view, setView] = useState<MapView>({ points: branches, bottom: START_HEIGHT * unit + insets.bottom });
  const [locationFailed, setLocationFailed] = useState(false);
  const notice = useTimeout();
  const keyboard = useKeyboardOverlap(body, true);

  const { position, locate } = useUserLocation(found => {
    const [first, second] = nearestFirst(branches, found);
    if (selectedId !== null || !first || !second || (first.distanceKm ?? Infinity) > NEARBY_KM) return;
    setView({ points: [found, first.branch, second.branch], bottom: START_HEIGHT * unit + insets.bottom });
  });

  const sorted = nearestFirst(branches, position);
  const selected = sorted.find(({ branch }) => branch.id === selectedId);
  const results = searchBranches(sorted, query);

  const tallest = bodyHeight - MAP_MARGIN * unit;
  const fullHeight = Math.min(FULL_HEIGHT * unit + insets.bottom, tallest);
  const openDetailHeight = detailHeight + DETAIL_PADDING * unit + insets.bottom;
  const heights = selected
    ? [SEARCH_HEIGHT * unit + insets.bottom, openDetailHeight]
    : [SEARCH_HEIGHT * unit + insets.bottom, START_HEIGHT * unit + insets.bottom, fullHeight];
  const lift = Math.min(keyboard, tallest - fullHeight);

  function select(id: string) {
    setSelectedId(id);
    setLevel(START_LEVEL);
    setView({ points: branches.filter(branch => branch.id === id), bottom: openDetailHeight });
  }

  function closeDetail() {
    if (selectedId === null) return;
    setSelectedId(null);
    setLevel(START_LEVEL);
  }

  async function showUser() {
    notice.clear();
    setLocationFailed(false);
    const found = position ?? await locate();
    if (found === 'settings') return;
    if (found) {
      setView({ points: [found], bottom: heights[level] ?? fullHeight });
      return;
    }
    setLocationFailed(true);
    notice.set(() => setLocationFailed(false), NOTICE_MS);
  }

  useAndroidBack(selected ? closeDetail : onBack);

  return (
    <ScreenTemplate title="ATM & cabang terdekat" onBack={onBack} body="none">
      <View ref={body} collapsable={false} style={styles.body} onLayout={({ nativeEvent }) => setBodyHeight(nativeEvent.layout.height)}>
        <BranchMap branches={branches} selectedId={selectedId} user={position} view={view} onPinPress={select} onMapPress={closeDetail} />
        <SnapSheet
          heights={heights}
          level={level}
          onLevelChange={setLevel}
          lift={lift}
          floating={lift > 0 ? null : (
            <View pointerEvents="box-none" style={styles.floating}>
              {locationFailed ? (
                <Card style={styles.notice}>
                  <InlineAlert icon message="Lokasimu belum ditemukan. Cek izin lokasi dan GPS." />
                </Card>
              ) : null}
              <Button label="Lokasi saya" onPress={() => void showUser()} style={styles.locate}>
                <IconTile icon="crosshairs-gps" iconSize={22} radius={22} background={colors.white} />
              </Button>
            </View>
          )}
          header={selected ? (
            <BranchDetail
              key={selected.branch.id}
              branch={selected.branch}
              distanceKm={selected.distanceKm}
              onClose={closeDetail}
              onLayout={({ nativeEvent }) => setDetailHeight(nativeEvent.layout.height)}
            />
          ) : (
            <SearchField
              accessibilityLabel="Cari kantor cabang"
              placeholder="Cari nama cabang atau alamat"
              value={query}
              onChangeText={setQuery}
              onFocus={() => setLevel(heights.length - 1)}
              autoCorrect={false}
              returnKeyType="search"
              style={styles.search}
            />
          )}
        >
          {selected ? null : (
            <BranchList
              results={results}
              located={position !== null}
              scrollable={level === heights.length - 1}
              bottomSpace={Math.max(keyboard - lift, insets.bottom) + 22 * unit}
              onSelect={select}
            />
          )}
        </SnapSheet>
      </View>
    </ScreenTemplate>
  );
}
