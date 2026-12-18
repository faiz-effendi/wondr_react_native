export const screens = {
  splash: 'splash',
  login: 'login',
  signIn: 'signIn',
  home: 'home',
  accountDetail: 'accountDetail',
  portfolio: 'portfolio',
  promoDetail: 'promoDetail',
  support: 'support',
  reportLookup: 'reportLookup',
  reportHistory: 'reportHistory',
  callReason: 'callReason',
  callWaiting: 'callWaiting',
  call: 'call',
  cardSettings: 'cardSettings',
} as const;

/** Every value of the `screens` constant: 'splash' | 'login' | ... */
export type ScreenName = (typeof screens)[keyof typeof screens];
