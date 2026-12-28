import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { cleanup, screen, userEvent, waitFor } from '@testing-library/react-native';
import type { CardStatus } from '@/shared/types';
import { renderScreen } from '@/testing/renderScreen';
import CardSettingsScreen from '../screens/cardSettingsScreen';

/** The simulated processing takes 1.2 seconds. */
const PROCESSING = { timeout: 4000 };

const onBlocked = jest.fn();
const onUnblocked = jest.fn();
const onBack = jest.fn();
const openScreen = (cardStatus: CardStatus = 'active') =>
  renderScreen(<CardSettingsScreen intent={null} cardStatus={cardStatus} onBlocked={onBlocked} onUnblocked={onUnblocked} onBack={onBack} />);
const button = (name: string) => screen.getByRole('button', { name });

/** Opens "Ganti PIN Kartu" and enters the new PIN. */
async function enterPin(user: ReturnType<typeof userEvent.setup>, pin: string) {
  await user.press(button('Ganti PIN Kartu'));
  await user.type(screen.getByLabelText('PIN baru'), pin);
  await user.press(button('Lanjut'));
}

beforeEach(() => {
  jest.clearAllMocks();
});

afterEach(async () => {
  await cleanup();
});

describe('CardSettingsScreen', () => {
  describe('a new PIN', () => {
    test.each([
      ['with the same digits', '111111', 'PIN tidak boleh angka yang sama semua.'],
      ['with digits in a row', '123456', 'PIN tidak boleh berurutan.'],
    ])('%s is refused', async (_name, pin, message) => {
      // Arrange
      const user = userEvent.setup();
      await openScreen();

      // Act
      await enterPin(user, pin);

      // Assert
      expect(screen.getByText(message)).toBeTruthy();
      expect(screen.queryByText('Konfirmasi PIN Baru')).toBeNull();
    });

    test('needs six digits', async () => {
      // Arrange
      const user = userEvent.setup();
      await openScreen();

      // Act
      await enterPin(user, '13579');

      // Assert
      expect(button('Lanjut')).toBeDisabled();
      expect(screen.queryByText('Konfirmasi PIN Baru')).toBeNull();
    });

    test('must be entered the same way twice', async () => {
      // Arrange
      const user = userEvent.setup();
      await openScreen();
      await enterPin(user, '135790');

      // Act
      await user.type(screen.getByLabelText('Konfirmasi PIN baru'), '135791');
      await user.press(button('Lanjut'));

      // Assert
      expect(screen.getByText('PIN tidak sama. Coba lagi.')).toBeTruthy();
      expect(screen.queryByText('Konfirmasi ganti PIN?')).toBeNull();
    });

    test('is changed after the confirmation', async () => {
      // Arrange
      const user = userEvent.setup();
      await openScreen();
      await enterPin(user, '135790');
      await user.type(screen.getByLabelText('Konfirmasi PIN baru'), '135790');
      await user.press(button('Lanjut'));

      // Act
      await user.press(button('Ya, ganti PIN'));

      // Assert
      expect(await screen.findByText('PIN kartu berhasil diganti', {}, PROCESSING)).toBeTruthy();
      expect(onBlocked).not.toHaveBeenCalled();
    });
  });

  describe('blocking the card', () => {
    test('happens after the confirmation', async () => {
      // Arrange
      const user = userEvent.setup();
      await openScreen();
      await user.press(button('Blokir Kartu'));

      // Act
      await user.press(button('Ya, blokir'));

      // Assert
      expect(await screen.findByText('Kartu berhasil diblokir', {}, PROCESSING)).toBeTruthy();
      expect(onBlocked).toHaveBeenCalledTimes(1);
    });

    test('does not happen after "Batal"', async () => {
      // Arrange
      const user = userEvent.setup();
      await openScreen();
      await user.press(button('Blokir Kartu'));

      // Act
      await user.press(button('Batal'));

      // Assert
      await waitFor(() => expect(screen.queryByText('Blokir kartu ini?')).toBeNull());
      expect(onBlocked).not.toHaveBeenCalled();
    });
  });

  describe('a blocked card', () => {
    test('cannot get a new PIN', async () => {
      // Arrange
      const user = userEvent.setup();
      await openScreen('blocked');

      // Act
      await user.press(button('Ganti PIN Kartu'));

      // Assert
      expect(screen.getByText('Kartu terblokir tidak bisa ganti PIN')).toBeTruthy();
      expect(screen.queryByText('Buat PIN Baru')).toBeNull();
    });

    test('can be unblocked', async () => {
      // Arrange
      const user = userEvent.setup();
      await openScreen('blocked');
      await user.press(button('Buka Blokir Kartu'));

      // Act
      await user.press(button('Ya, buka blokir'));

      // Assert
      expect(await screen.findByText('Blokir kartu berhasil dibuka', {}, PROCESSING)).toBeTruthy();
      expect(onUnblocked).toHaveBeenCalledTimes(1);
    });
  });
});
