export const screens = {
  splash: 'splash',
  login: 'login',
  home: 'home',
  support: 'support',
  reportLookup: 'reportLookup',
  callReason: 'callReason',
  callWaiting: 'callWaiting',
  call: 'call',
  cardSettings: 'cardSettings',
} as const;

/** Every value of the `screens` constant: 'splash' | 'login' | ... */
export type ScreenName = (typeof screens)[keyof typeof screens];
