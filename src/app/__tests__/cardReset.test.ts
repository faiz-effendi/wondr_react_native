import { beforeEach, expect, it, jest } from '@jest/globals';
import { useAuthStore } from '@/features/auth';
import { useCardStore } from '@/features/card';
import '../navigation/NavigationSession';

// The call feature needs native modules, and is not used here.
jest.mock('@/features/call', () => ({ useCall: jest.fn() }));

const { setAuth } = useAuthStore.getState();
const status = () => useCardStore.getState().getCard().status;

beforeEach(() => {
  setAuth({ signedIn: true });
  useCardStore.getState().setCardStatus('blocked');
});

it('makes the card active again when the session ends', () => {
  setAuth({ signedIn: false });
  expect(status()).toBe('active');
});

it('keeps the card blocked while the session stays open', () => {
  setAuth({ biometricsEnabled: true });
  expect(status()).toBe('blocked');
});
