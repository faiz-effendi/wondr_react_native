import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { cleanup, screen, userEvent } from '@testing-library/react-native';
import { callerCall, fakeCall } from '@/testing/callState';
import { renderScreen } from '@/testing/renderScreen';
import { useCall } from '../CallContext';
import CallWaitingScreen from '../screens/callWaitingScreen';
import type { CallState } from '../types';

// The call itself is covered by callController.test.ts.
jest.mock('../CallContext', () => ({ useCall: jest.fn() }));

const onExit = jest.fn();
const onRetry = jest.fn();
const button = (name: string) => screen.getByRole('button', { name });

/** Opens the screen while the call is in this state, and returns the actions of the call. */
async function openScreen(state: Partial<CallState>) {
  const call = fakeCall(state);
  jest.mocked(useCall).mockReturnValue(call);
  await renderScreen(<CallWaitingScreen onExit={onExit} onRetry={onRetry} />);
  return call;
}

beforeEach(() => {
  jest.clearAllMocks();
});

afterEach(async () => {
  await cleanup();
});

describe('CallWaitingScreen', () => {
  describe('in the queue', () => {
    test('shows the reason and the place in the queue', async () => {
      // Act
      await openScreen({ call: callerCall({ callReason: 'FAILED_TRANSACTION' }), queuePosition: 3 });

      // Assert
      expect(screen.getByText('Menghubungkan ke CS…')).toBeTruthy();
      expect(screen.getByLabelText('Keperluan: Transaksi gagal')).toBeTruthy();
      expect(screen.getByLabelText('Antrian ke: 3')).toBeTruthy();
    });

    test('"Batalkan Panggilan" cancels the call', async () => {
      // Arrange
      const user = userEvent.setup();
      const call = await openScreen({ call: callerCall() });

      // Act
      await user.press(button('Batalkan Panggilan'));

      // Assert
      expect(call.cancel).toHaveBeenCalledTimes(1);
    });

    test('cannot be cancelled twice', async () => {
      // Act
      await openScreen({ call: callerCall(), ending: true });

      // Assert
      expect(button('Membatalkan…')).toBeDisabled();
    });
  });

  describe('when no agent answered', () => {
    test('"Coba Lagi" calls again with the same reason', async () => {
      // Arrange
      const user = userEvent.setup();
      await openScreen({ phase: 'ended', call: callerCall({ status: 'MISSED', callReason: 'BLOCK_CARD' }) });
      expect(screen.getByText('CS sedang sibuk')).toBeTruthy();

      // Act
      await user.press(button('Coba Lagi'));

      // Assert
      expect(onRetry.mock.calls).toEqual([['BLOCK_CARD']]);
    });

    test('"Kembali" leaves the call', async () => {
      // Arrange
      const user = userEvent.setup();
      await openScreen({ phase: 'ended', call: callerCall({ status: 'MISSED' }) });

      // Act
      await user.press(button('Kembali'));

      // Assert
      expect(onExit).toHaveBeenCalledTimes(1);
    });
  });

  test('says why the call could not start', async () => {
    // Act
    await openScreen({ phase: 'ended', errorMessage: 'Layanan CS sedang gangguan. Coba lagi nanti.' });

    // Assert
    expect(screen.getByText('Panggilan gagal dimulai')).toBeTruthy();
    expect(screen.getByText('Layanan CS sedang gangguan. Coba lagi nanti.')).toBeTruthy();
  });

  test('leaves by itself when the call was cancelled', async () => {
    // Act
    await openScreen({ phase: 'ended', call: callerCall({ status: 'CANCELLED' }) });

    // Assert
    expect(onExit).toHaveBeenCalledTimes(1);
  });
});
