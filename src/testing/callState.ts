import { jest } from '@jest/globals';
import type { CallerCall } from '@/features/call/api/types';
import type { UseCallResult } from '@/features/call/CallContext';
import type { CallState } from '@/features/call/types';

export const callerCall = (overrides: Partial<CallerCall> = {}): CallerCall => ({
  uuid: 'call-1', status: 'QUEUED', callReason: 'GENERAL', verificationStatus: 'UNVERIFIED',
  queuedAt: '2026-12-01T00:00:00.000Z', answeredAt: null, endedAt: null,
  ...overrides,
});

export const callState = (overrides: Partial<CallState> = {}): CallState => ({
  phase: 'active', reason: 'GENERAL', call: null, queuePosition: null, mediaState: 'idle', candidateType: null,
  agentConnection: null, muted: false, speakerOn: false, ending: false, endedByMe: false, answeredLocalAt: null,
  endedLocalAt: null, consentPrompt: null, preConsent: null, cardBlocked: null, ticket: null, errorMessage: null,
  ...overrides,
});

/** What useCall() returns, with every action replaced. */
export const fakeCall = (state: Partial<CallState> = {}) => ({
  state: callState(state),
  startGuestCall: jest.fn<UseCallResult['startGuestCall']>(),
  startCustomerCall: jest.fn<UseCallResult['startCustomerCall']>(),
  cancel: jest.fn<UseCallResult['cancel']>().mockResolvedValue(undefined),
  hangUp: jest.fn<UseCallResult['hangUp']>().mockResolvedValue(undefined),
  setMuted: jest.fn<UseCallResult['setMuted']>(),
  toggleSpeaker: jest.fn<UseCallResult['toggleSpeaker']>(),
  answerConsent: jest.fn<UseCallResult['answerConsent']>().mockResolvedValue(undefined),
  reset: jest.fn<UseCallResult['reset']>(),
  onGuestTicket: jest.fn<UseCallResult['onGuestTicket']>(),
});
