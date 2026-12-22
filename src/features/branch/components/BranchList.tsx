import type { ComponentRef } from 'react';
import { useEffect, useRef } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { AppText, Divider, EmptyState, IconTile, ListRow } from '@/shared/components';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { colors } from '@/shared/theme/colors';
import type { BranchResult } from '../branchSearch';

interface BranchListProps {
  results: BranchResult[];
  /** Only at full height: below that, dragging the list moves the card. */
  scrollable: boolean;
  /** Free space under the last row, for the keyboard or the navigation bar. */
  bottomSpace: number;
  onSelect: (id: string) => void;
}

/** Branches in the card under the map. */
export default function BranchList({ results, scrollable, bottomSpace, onSelect }: BranchListProps) {
  const { styles } = useScreenStyles(createStyles);
  const list = useRef<ComponentRef<typeof FlatList<BranchResult>>>(null);

  // The lower card has room for two rows: show the first two.
  useEffect(() => {
    if (!scrollable) list.current?.scrollToOffset({ offset: 0, animated: false });
  }, [scrollable]);

  return (
    <>
      <View style={styles.heading}>
        <AppText variant="subtitle" accessibilityRole="header">Kantor cabang BNI</AppText>
        <AppText variant="caption" color={colors.textSecondary}>{results.length} kantor cabang</AppText>
      </View>
      <FlatList
        ref={list}
        data={results}
        keyExtractor={({ branch }) => branch.id}
        renderItem={({ item: { branch } }) => (
          <ListRow
            title={branch.name}
            description={branch.address}
            leading={<IconTile icon="atm" iconSize={26} background={colors.turquoise} />}
            trailing={null}
            onPress={() => onSelect(branch.id)}
            accessibilityLabel={`${branch.name}, ${branch.address}`}
            style={styles.row}
          />
        )}
        ItemSeparatorComponent={Divider}
        ListEmptyComponent={
          <EmptyState icon="magnify" title="Cabang tidak ditemukan" message="Coba nama cabang atau nama jalan lain." style={styles.empty} />
        }
        scrollEnabled={scrollable}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom: bottomSpace }]}
      />
    </>
  );
}

const createStyles = (u: number) => StyleSheet.create({
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24 * u, paddingTop: 20 * u, paddingBottom: 4 * u },
  content: { paddingHorizontal: 24 * u },
  row: { minHeight: 64 * u, paddingVertical: 10 * u },
  empty: { marginTop: 8 * u },
});
