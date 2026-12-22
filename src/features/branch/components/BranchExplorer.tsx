import type { ComponentRef } from 'react';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Card, IconTile, InlineAlert, SearchField, SnapSheet } from '@/shared/components';
import useAndroidBack from '@/shared/hooks/useAndroidBack';
import useKeyboardOverlap from '@/shared/hooks/useKeyboardOverlap';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import useTimeout from '@/shared/hooks/useTimeout';
import { colors } from '@/shared/theme/colors';
import type { Branch, Coordinates } from '../branches';
import { nearestFirst, searchBranches } from '../branchSearch';
import useUserLocation from '../hooks/useUserLocation';
import BranchDetail from './BranchDetail';
import BranchList from './BranchList';
import BranchMap from './BranchMap';
import type { MapView } from './BranchMap';

// Card heights in design units (FigCraft 03h): search only, search with two rows, and full.
const SEARCH_HEIGHT = 104;
/** Part of SEARCH_HEIGHT that is below the search field. */
const SEARCH_PADDING = 22;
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

/** The user with the two nearest branches, or every branch when the user is unknown or far away. */
function startPoints(branches: Branch[], user: Coordinates | null): Coordinates[] {
  const [first, second] = nearestFirst(branches, user);
  if (!user || !first || !second || (first.distanceKm ?? Infinity) > NEARBY_KM) return branches;
  return [user, first.branch, second.branch];
}

interface BranchExplorerProps {
  branches: Branch[];
  onBack: () => void;
}

/** The map with the card over it: search, list and branch detail. */
export default function BranchExplorer({ branches, onBack }: BranchExplorerProps) {
  const { unit, height: windowHeight, styles } = useScreenStyles(createStyles);
  const insets = useSafeAreaInsets();
  const body = useRef<ComponentRef<typeof View>>(null);
  const [bodyHeight, setBodyHeight] = useState(windowHeight - 90 * unit);
  const [detailHeight, setDetailHeight] = useState(220 * unit);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [level, setLevel] = useState(START_LEVEL);
  const { position, locate } = useUserLocation();
  const startHeight = START_HEIGHT * unit + insets.bottom;
  const [view, setView] = useState<MapView>(() => ({ points: startPoints(branches, position), bottom: startHeight }));
  const [locationFailed, setLocationFailed] = useState(false);
  const notice = useTimeout();
  const keyboard = useKeyboardOverlap(body, true);

  // Only for the first position: an update later must not move the map away from what the user is looking at.
  const [located, setLocated] = useState(position !== null);
  useEffect(() => {
    if (located || !position) return;
    setLocated(true);
    if (selectedId === null) setView({ points: startPoints(branches, position), bottom: startHeight });
  }, [located, position, selectedId, branches, startHeight]);

  const sorted = nearestFirst(branches, position);
  const selected = sorted.find(({ branch }) => branch.id === selectedId);
  const results = searchBranches(sorted, query);

  const tallest = bodyHeight - MAP_MARGIN * unit;
  const fullHeight = Math.min(FULL_HEIGHT * unit + insets.bottom, tallest);
  const openDetailHeight = detailHeight + DETAIL_PADDING * unit + insets.bottom;
  // The free space under the search field is where the navigation bar goes, so the list does not show there.
  const searchHeight = SEARCH_HEIGHT * unit + Math.max(0, insets.bottom - SEARCH_PADDING * unit);
  const heights = selected ? [searchHeight, openDetailHeight] : [searchHeight, startHeight, fullHeight];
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
  );
}

const createStyles = (u: number) => StyleSheet.create({
  body: { flex: 1, overflow: 'hidden' },
  floating: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 12 * u, paddingHorizontal: 24 * u, paddingBottom: 16 * u },
  locate: { borderRadius: 22 * u, boxShadow: `0 ${2 * u}px ${6 * u}px rgba(17, 17, 17, 0.25)` },
  notice: { flex: 1, paddingHorizontal: 12 * u, paddingVertical: 10 * u },
  // The field on the white card of the design: filled, without an outline.
  search: { minHeight: 50 * u, borderWidth: 0, backgroundColor: '#F5F5F5' },
});
