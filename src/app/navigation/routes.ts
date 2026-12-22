import type { ConsentDecision } from '@/features/call';
import type { CardIntent } from '@/shared/types';

/** Who places the call. Fixed when the call flow opens: a session that ends mid-call does not turn it into a guest call. */
export type CallOrigin = 'customer' | 'guest';

/** Every route and its params. A type alias, not an interface: React Navigation needs the implicit index signature. */
export type RootStackParamList = {
  login: undefined;
  signIn: undefined;
  home: undefined;
  accountDetail: { accountId: string };
  portfolio: undefined;
  promoDetail: { promoId: string };
  nearestBranch: undefined;
  support: undefined;
  reportLookup: undefined;
  reportHistory: undefined;
  callReason: { origin: CallOrigin };
  /** `consent` is the answer from the dialog before queueing (R03); "Coba Lagi" reuses it instead of asking again. */
  callWaiting: { origin: CallOrigin; consent: ConsentDecision };
  call: { origin: CallOrigin };
  cardSettings: { intent: CardIntent };
};

export type RouteName = keyof RootStackParamList;
