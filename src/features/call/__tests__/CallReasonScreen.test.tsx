import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { cleanup, screen, userEvent } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { renderScreen } from '@/testing/renderScreen';
import type { CallReason } from '../api/types';
import CallReasonScreen from '../screens/callReasonScreen';
import { requestMicPermission } from '../services/micPermission';

jest.mock('../services/callPermissions', () => ({ requestCallPermissions: async () => undefined }));
jest.mock('../services/micPermission', () => ({ requestMicPermission: jest.fn() }));

/** The handle first moves to the end. */
const SWIPE = { timeout: 4000 };

const microphone = jest.mocked(requestMicPermission);
const onStart = jest.fn();
const openScreen = (initialReason?: CallReason) =>
  renderScreen(<CallReasonScreen onBack={jest.fn()} backLabel="Kembali" initialReason={initialReason} onStart={onStart} />);
const button = (name: string) => screen.getByRole('button', { name });
const checked = () => screen.getAllByRole('radio').map(option => option.props.accessibilityState?.checked);

/** Two taps do the same as the swipe. */
async function swipeToCall(user: ReturnType<typeof userEvent.setup>) {
  await user.press(button('Geser untuk telepon'));
  await user.press(button('Ketuk lagi untuk telepon'));
}

beforeEach(() => {
  jest.clearAllMocks();
  microphone.mockReset().mockResolvedValue('granted');
});

afterEach(async () => {
  await cleanup();
});

describe('CallReasonScreen', () => {
  describe('the reason', () => {
    test('must be picked before calling', async () => {
      // Act
      await openScreen();

      // Assert
      expect(button('Pilih keperluan dulu')).toBeDisabled();
      expect(checked()).toEqual([false, false, false, false, false]);
    });

    test('"Transaksi gagal" is the first one', async () => {
      // Act
      await openScreen();

      // Assert
      expect(screen.getAllByRole('radio')[0]).toBe(screen.getByRole('radio', { name: /^Transaksi gagal/ }));
    });

    test('can already be selected, and changed', async () => {
      // Arrange
      const user = userEvent.setup();
      await openScreen('FAILED_TRANSACTION');
      expect(checked()).toEqual([true, false, false, false, false]);

      // Act
      await user.press(screen.getByRole('radio', { name: /^Blokir kartu/ }));

      // Assert
      expect(checked()).toEqual([false, false, false, true, false]);
    });
  });

  describe('the consent', () => {
    test('starts the call with the reason after "Lanjutkan"', async () => {
      // Arrange
      const user = userEvent.setup();
      await openScreen();
      await user.press(screen.getByRole('radio', { name: /^Transaksi gagal/ }));
      await swipeToCall(user);
      expect(await screen.findByText('Rekam panggilan dan akses lokasi', {}, SWIPE)).toBeTruthy();
      expect(onStart).not.toHaveBeenCalled();

      // Act
      await user.press(button('Lanjutkan'));

      // Assert
      expect(onStart.mock.calls).toEqual([['FAILED_TRANSACTION']]);
    });

    test('starts no call after "Batal"', async () => {
      // Arrange
      const user = userEvent.setup();
      await openScreen('GENERAL');
      await swipeToCall(user);
      await screen.findByText('Rekam panggilan dan akses lokasi', {}, SWIPE);

      // Act
      await user.press(button('Batal'));

      // Assert
      expect(onStart).not.toHaveBeenCalled();
      expect(await screen.findByRole('button', { name: 'Geser untuk telepon' })).toBeTruthy();
    });
  });

  describe('without the microphone', () => {
    test('asks again after it was refused', async () => {
      // Arrange
      const user = userEvent.setup();
      microphone.mockResolvedValueOnce('denied').mockResolvedValueOnce('granted');
      await openScreen('GENERAL');
      await swipeToCall(user);
      expect(await screen.findByText('Mikrofon belum diizinkan', {}, SWIPE)).toBeTruthy();

      // Act
      await user.press(button('Izinkan'));

      // Assert
      expect(await screen.findByText('Rekam panggilan dan akses lokasi')).toBeTruthy();
      expect(microphone).toHaveBeenCalledTimes(2);
    });

    test('opens the settings when Android no longer asks', async () => {
      // Arrange
      const user = userEvent.setup();
      const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);
      microphone.mockResolvedValue('blocked');
      await openScreen('GENERAL');
      await swipeToCall(user);
      await screen.findByText('Mikrofon belum diizinkan', {}, SWIPE);

      // Act
      await user.press(button('Buka Pengaturan'));

      // Assert
      expect(openSettings).toHaveBeenCalledTimes(1);
      expect(onStart).not.toHaveBeenCalled();
    });
  });
});
