import { useIsFocused } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuthStore } from '@/features/auth';
import { CardSettingsScreen, useCardStore } from '@/features/card';
import useAndroidBack from '@/shared/hooks/useAndroidBack';
import { useNavigationSession } from '../NavigationSession';
import SessionOnly from '../SessionOnly';
import { resetTo } from '../navigationRef';
import type { RootStackParamList } from '../routes';

export function CardSettingsRoute({ route }: NativeStackScreenProps<RootStackParamList, 'cardSettings'>) {
  const { resetToWelcome } = useNavigationSession();
  const cardStatus = useCardStore(state => state.status);
  const setCardStatus = useCardStore(state => state.setCardStatus);

  // Back goes to Home, not to Bantuan. A guest who signed in from Bantuan has no Home in the history yet.
  function leave() {
    if (useAuthStore.getState().getAuth().signedIn) resetTo('home');
    else resetToWelcome();
  }

  useAndroidBack(leave, useIsFocused());

  return (
    <SessionOnly onSignedOut={resetToWelcome}>
      <CardSettingsScreen
        intent={route.params.intent}
        cardStatus={cardStatus}
        onBlocked={() => setCardStatus('blocked')}
        onUnblocked={() => setCardStatus('active')}
        onBack={leave}
      />
    </SessionOnly>
  );
}
