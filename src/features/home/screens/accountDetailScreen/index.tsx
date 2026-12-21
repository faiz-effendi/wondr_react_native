import { Text, View } from 'react-native';
import { ActionTile, ScreenTemplate } from '@/shared/components';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import AccountCard from '../../components/AccountCard';
import EntryList from '../../components/EntryList';
import { accountActions, accounts, transactions } from '../../data';
import { createStyles } from './styles';

interface AccountDetailScreenProps {
  accountId: string;
  onBack: () => void;
}

/** Account detail (FigCraft 03a): balance card, quick actions and the latest transactions. */
export default function AccountDetailScreen({ accountId, onBack }: AccountDetailScreenProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const account = accounts.find(item => item.id === accountId) ?? accounts[0];
  if (!account) return null;

  return (
    <ScreenTemplate title="Detail rekening" onBack={onBack} scrollProps={{ showsVerticalScrollIndicator: false }} contentContainerStyle={styles.content}>
      <AccountCard account={account} variant="detail" />

      <View style={styles.actions}>
        {accountActions.map(action => (
          <ActionTile key={action.label} icon={action.icon} label={action.label} accessibilityLabel={action.label}
            active={false} width={78 * unit} onPress={() => undefined} />
        ))}
      </View>

      <View style={styles.history}>
        <View style={styles.sectionHeading}>
          <Text accessibilityRole="header" style={styles.heading}>Riwayat transaksi</Text>
          <Text style={styles.link}>Lihat semua</Text>
        </View>
        <EntryList entries={transactions} />
      </View>
    </ScreenTemplate>
  );
}
