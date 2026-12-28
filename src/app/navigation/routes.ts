import type { CallOrigin, CallReason } from '@/features/call';
import type { CardIntent } from '@/shared/types';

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
  /** `ticketNumber` comes from a notification: the form opens with that number filled in. */
  reportLookup: { ticketNumber?: string } | undefined;
  /** `ticketNumber` comes from a notification: the history opens with that report on top. */
  reportHistory: { ticketNumber?: string } | undefined;
  /** `reason` is selected when the screen opens; the user can still change it. */
  callReason: { origin: CallOrigin; reason?: CallReason };
  callWaiting: { origin: CallOrigin };
  call: { origin: CallOrigin };
  cardSettings: { intent: CardIntent };
};

export type RouteName = keyof RootStackParamList;
