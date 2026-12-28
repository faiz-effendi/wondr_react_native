import type { CallReason } from '@/features/call';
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
  /** `reason` is selected when the screen opens; the user can still change it. */
  callReason: { origin: CallOrigin; reason?: CallReason };
  callWaiting: { origin: CallOrigin };
  call: { origin: CallOrigin };
  cardSettings: { intent: CardIntent };
};

export type RouteName = keyof RootStackParamList;
