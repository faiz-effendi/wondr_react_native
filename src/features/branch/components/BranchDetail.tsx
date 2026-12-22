import { useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { Linking, StyleSheet, View } from 'react-native';
import { AppText, Button, IconTile, InfoRow, InlineAlert, ListRow, PillButton, WondrIcon } from '@/shared/components';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { colors } from '@/shared/theme/colors';
import { BNI_CALL } from '../branches';
import type { Branch } from '../branches';
import { formatDistance } from '../branchSearch';

interface BranchDetailProps {
  branch: Branch;
  distanceKm: number | null;
  onClose: () => void;
  onLayout: (event: LayoutChangeEvent) => void;
}

/** The selected branch, in the card under the map. */
export default function BranchDetail({ branch, distanceKm, onClose, onLayout }: BranchDetailProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const [error, setError] = useState('');
  const { name, address, phone, weekdayHours, latitude, longitude } = branch;

  async function open(url: string, failure: string) {
    setError('');
    try {
      await Linking.openURL(url);
    } catch {
      setError(failure);
    }
  }

  return (
    <View style={styles.detail} onLayout={onLayout}>
      <ListRow
        title={name}
        description={address}
        leading={<IconTile icon="atm" iconSize={26} background={colors.orange} />}
        trailing={
          <Button label="Tutup detail cabang" onPress={onClose} style={styles.close}>
            <WondrIcon name="close" size={24 * unit} />
          </Button>
        }
        style={styles.name}
      />
      {distanceKm === null ? null : <InfoRow label="Jarak dari kamu" value={formatDistance(distanceKm)} />}
      <InfoRow label="Senin–Jumat" value={weekdayHours ?? 'Jam buka belum tersedia'} />
      <InfoRow label={phone ? 'Telepon' : 'BNI Call'} value={phone ? `(${phone.slice(0, 3)}) ${phone.slice(3)}` : BNI_CALL} />
      <AppText variant="caption" color={colors.textSecondary}>Jam dan telepon bisa berubah.</AppText>
      {error ? <InlineAlert message={error} /> : null}
      <View style={styles.actions}>
        <PillButton
          label="Telepon"
          variant="secondary"
          icon="phone-outline"
          onPress={() => open(`tel:${phone ?? BNI_CALL}`, 'Aplikasi telepon belum bisa dibuka.')}
          style={styles.call}
        />
        <PillButton
          label="Petunjuk arah"
          icon="directions"
          onPress={() => open(`https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`, 'Petunjuk arah belum bisa dibuka.')}
          style={styles.directions}
        />
      </View>
    </View>
  );
}

const createStyles = (u: number) => StyleSheet.create({
  detail: { gap: 8 * u },
  name: { minHeight: 44 * u, paddingVertical: 0, marginBottom: 4 * u },
  close: { width: 44 * u, height: 44 * u, marginRight: -10 * u, alignItems: 'center', justifyContent: 'center' },
  actions: { flexDirection: 'row', gap: 12 * u, marginTop: 8 * u },
  call: { flex: 1 },
  directions: { flex: 1.5 },
});
