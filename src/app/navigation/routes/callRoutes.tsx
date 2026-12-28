import { useCallback, useEffect } from 'react';
import { Alert } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQueryClient } from '@tanstack/react-query';
import { customerAuth, useAuthStore } from '@/features/auth';
import { CallReasonScreen, CallScreen, CallWaitingScreen, useCall } from '@/features/call';
import { reportKeys } from '@/features/report';
import type { CallOrigin, CallReason } from '@/features/call';
import useAndroidBack from '@/shared/hooks/useAndroidBack';
import { useNavigationSession } from '../NavigationSession';
import { currentRoute, replaceFrom, returnToSupport } from '../navigationRef';
import type { RootStackParamList, RouteName } from '../routes';

const callRoutes: (RouteName | undefined)[] = ['callReason', 'callWaiting', 'call'];

/** What the three call screens share: starting a call, and where leaving the flow goes. */
function useCallFlow(origin: CallOrigin) {
  const { resetToWelcome } = useNavigationSession();
  const { startGuestCall, startCustomerCall, reset } = useCall();
  const signedIn = useAuthStore(state => state.signedIn);
  const needsSignIn = origin === 'customer' && !signedIn;

  const leave = useCallback(() => {
    // reset() makes the waiting screen report "cancelled", which leaves again: only the first one may navigate.
    if (!callRoutes.includes(currentRoute())) return;
    if (origin === 'customer' && !useAuthStore.getState().getAuth().signedIn) {
      resetToWelcome();
    } else {
      reset({ keepCustomerTickets: true });
      returnToSupport();
    }
  }, [origin, reset, resetToWelcome]);

  /**
   * False when the customer session has ended: the flow is left instead. Every call has the recording consent: without
   * "Lanjutkan" on the card before it, no call starts.
   */
  function start(reason: CallReason): boolean {
    if (origin === 'guest') {
      void startGuestCall(reason, 'GIVEN');
      return true;
    }
    if (!useAuthStore.getState().getAuth().signedIn) {
      leave();
      return false;
    }
    void startCustomerCall(reason, customerAuth.getAccessToken, 'GIVEN');
    return true;
  }

  return { needsSignIn, exitLabel: needsSignIn ? 'Masuk kembali' : 'Kembali ke Bantuan', leave, start };
}

export function CallReasonRoute({ route }: NativeStackScreenProps<RootStackParamList, 'callReason'>) {
  const { origin, reason: initialReason } = route.params;
  const { exitLabel, leave, start } = useCallFlow(origin);

  useAndroidBack(leave, useIsFocused());

  return (
    <CallReasonScreen
      onBack={leave}
      backLabel={exitLabel}
      initialReason={initialReason}
      onStart={reason => {
        // Start first: the waiting screen treats an idle call as cancelled.
        if (start(reason)) replaceFrom('callReason', 'callWaiting', { origin });
      }}
    />
  );
}

export function CallWaitingRoute({ route }: NativeStackScreenProps<RootStackParamList, 'callWaiting'>) {
  const { origin } = route.params;
  const { needsSignIn, exitLabel, leave, start } = useCallFlow(origin);
  const { state, cancel } = useCall();
  const answered = state.call?.status === 'ONGOING' || state.answeredLocalAt !== null;

  useEffect(() => {
    if (answered) replaceFrom('callWaiting', 'call', { origin });
  }, [answered, origin]);

  useAndroidBack(() => {
    if (state.phase === 'ended' || state.phase === 'idle') {
      leave();
      return;
    }
    Alert.alert('Batalkan panggilan?', 'Kamu akan keluar dari antrian Customer Service.', [
      { text: 'Lanjut menunggu', style: 'cancel' },
      { text: 'Batalkan', style: 'destructive', onPress: () => void cancel() },
    ]);
  }, useIsFocused());

  return (
    <CallWaitingScreen
      onExit={leave}
      onRetry={needsSignIn ? undefined : reason => { start(reason); }}
      exitLabel={origin === 'customer' ? exitLabel : undefined}
    />
  );
}

export function CallRoute({ route }: NativeStackScreenProps<RootStackParamList, 'call'>) {
  const { exitLabel, leave } = useCallFlow(route.params.origin);
  const { state, hangUp } = useCall();
  const queryClient = useQueryClient();
  const finished = state.phase === 'ended' || state.phase === 'idle';

  // The agent may have created or changed a report during the call.
  useEffect(() => () => {
    void queryClient.invalidateQueries({ queryKey: reportKeys.all });
  }, [queryClient]);

  useAndroidBack(() => {
    if (finished || state.call?.status !== 'ONGOING') {
      leave();
      return;
    }
    Alert.alert('Tutup panggilan?', 'Panggilan akan diakhiri.', [
      { text: 'Lanjutkan', style: 'cancel' },
      { text: 'Tutup panggilan', style: 'destructive', onPress: () => void hangUp() },
    ]);
  }, useIsFocused());

  return <CallScreen onExit={leave} returnPlace="Bantuan" exitLabel={exitLabel} />;
}
