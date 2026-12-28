import { beforeEach, expect, jest, test } from '@jest/globals';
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

test('makes the card active again when the session ends', () => {
  // Act
  setAuth({ signedIn: false });

  // Assert
  expect(status()).toBe('active');
});

test('keeps the card blocked while the session stays open', () => {
  // Act
  setAuth({ biometricsEnabled: true });

  // Assert
  expect(status()).toBe('blocked');
});
