import { useState } from 'react';
import type { RefreshControlProps } from 'react-native';
import { RefreshControl } from 'react-native';
import { colors } from '../../theme/colors';

interface PullToRefreshProps extends Omit<RefreshControlProps, 'refreshing' | 'onRefresh'> {
  /** The spinner turns until this settles. */
  onRefresh: () => Promise<unknown>;
}

/** For the `refreshControl` of a list: the ring fills while pulling down, then turns until the new data is in. */
export default function PullToRefresh({ onRefresh, ...props }: PullToRefreshProps) {
  const [refreshing, setRefreshing] = useState(false);

  function refresh() {
    setRefreshing(true);
    void onRefresh().catch(() => undefined).finally(() => setRefreshing(false));
  }

  // On Android the list puts its style and content in `props`.
  return (
    <RefreshControl
      {...props}
      refreshing={refreshing}
      onRefresh={refresh}
      colors={[colors.tealIcon]}
      tintColor={colors.tealIcon}
    />
  );
}
