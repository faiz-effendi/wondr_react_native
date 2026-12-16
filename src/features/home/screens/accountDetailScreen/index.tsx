import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ActionTile from '@/shared/components/ActionTile';
import ScreenHeader from '@/shared/components/ScreenHeader';
import useScreenStyles from '@/shared/hooks/useScreenStyles';
import { colors } from '@/shared/theme/colors';
import { globalStyles } from '@/shared/theme/globalStyles';
import EntryList from '../../components/EntryList';
import { accountActions, accounts, formatRupiah, transactions } from '../../data';
import { createStyles } from './styles';

interface AccountDetailScreenProps {
  accountId: string;
  onBack: () => void;
}

/** Account detail (FigCraft 03a): balance card, quick actions and the latest transactions. */
export default function AccountDetailScreen({ accountId, onBack }: AccountDetailScreenProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const insets = useSafeAreaInsets();
  const account = accounts.find(item => item.id === accountId) ?? accounts[0];
  if (!account) return null;
  const ink = account.lightText ? colors.white : colors.ink;

  return (
    <View style={[globalStyles.screen, { paddingTop: insets.top + 4 * unit }]}>
      <ScreenHeader title="Detail rekening" onBack={onBack} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 * unit }]}>
        <View accessible accessibilityLabel={`${account.name}, ${account.number}, saldo tersedia ${formatRupiah(account.balance)}`}
          style={[styles.card, { backgroundColor: account.color }]}>
          <View pointerEvents="none" style={styles.decorBig} />
          <View pointerEvents="none" style={styles.decorSmall} />
          <View style={styles.cardTop}>
            <View>
              <Text style={[styles.name, { color: ink }]}>{account.name}</Text>
              <Text style={[styles.number, { color: ink }]}>{account.number}</Text>
            </View>
            {account.primary ? <View style={styles.primary}><Text style={styles.primaryText}>Primary</Text></View> : null}
          </View>
          <View>
            <Text style={[styles.balanceCaption, { color: ink }]}>Saldo tersedia</Text>
            <Text style={[styles.balance, { color: ink }]}>{formatRupiah(account.balance)}</Text>
          </View>
        </View>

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
      </ScrollView>
    </View>
  );
}
