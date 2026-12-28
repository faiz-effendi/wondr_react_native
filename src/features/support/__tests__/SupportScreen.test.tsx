import type { ComponentProps } from 'react';
import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { cleanup, screen, userEvent } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { ApiError } from '@/lib/http/httpClient';
import { renderScreen } from '@/testing/renderScreen';
import SupportScreen from '../screens/supportScreen';

type Props = ComponentProps<typeof SupportScreen>;

/** A guest without biometric sign-in, unless the test says otherwise. */
function createProps(overrides: Partial<Props> = {}): Props {
  return {
    focused: true,
    signedIn: false,
    biometricsEnabled: false,
    onBiometricSignIn: jest.fn<Props['onBiometricSignIn']>().mockResolvedValue(undefined),
    onSignInRequired: jest.fn(),
    backLabel: 'Kembali ke login',
    onBack: jest.fn(),
    onOpenCall: jest.fn(),
    onOpenTransactionCall: jest.fn(),
    onOpenReports: jest.fn(),
    onOpenCardSettings: jest.fn(),
    ...overrides,
  };
}

const button = (name: string) => screen.getByRole('button', { name });
const openURL = jest.spyOn(Linking, 'openURL');

beforeEach(() => {
  openURL.mockReset();
});

afterEach(async () => {
  await cleanup();
});

describe('SupportScreen', () => {
  describe('a card service', () => {
    test('opens at once for a signed-in customer', async () => {
      // Arrange
      const user = userEvent.setup();
      const props = createProps({ signedIn: true });
      await renderScreen(<SupportScreen {...props} />);

      // Act
      await user.press(button('Blokir kartu di wondr'));

      // Assert
      expect(props.onOpenCardSettings).toHaveBeenCalledWith('block');
      expect(props.onBiometricSignIn).not.toHaveBeenCalled();
    });

    test('asks a guest to sign in first', async () => {
      // Arrange
      const user = userEvent.setup();
      const props = createProps();
      await renderScreen(<SupportScreen {...props} />);

      // Act
      await user.press(button('Lupa / reset PIN'));

      // Assert
      expect(props.onSignInRequired).toHaveBeenCalledTimes(1);
      expect(props.onOpenCardSettings).not.toHaveBeenCalled();
    });

    test('opens after a fingerprint sign-in', async () => {
      // Arrange
      const user = userEvent.setup();
      const props = createProps({ biometricsEnabled: true });
      await renderScreen(<SupportScreen {...props} />);

      // Act
      await user.press(button('Lupa / reset PIN'));

      // Assert
      expect(props.onOpenCardSettings).toHaveBeenCalledWith('changePin');
    });

    test('stays closed and says why when the fingerprint sign-in fails', async () => {
      // Arrange
      const user = userEvent.setup();
      const onBiometricSignIn = jest.fn<Props['onBiometricSignIn']>().mockRejectedValue(new Error('cancelled'));
      const props = createProps({ biometricsEnabled: true, onBiometricSignIn });
      await renderScreen(<SupportScreen {...props} />);

      // Act
      await user.press(button('Blokir kartu di wondr'));

      // Assert
      expect(screen.getByText('Biometrik belum berhasil. Coba lagi atau masuk dengan kata sandi.')).toBeTruthy();
      expect(props.onOpenCardSettings).not.toHaveBeenCalled();
    });

    test('asks for the password when the saved sign-in is refused', async () => {
      // Arrange
      const user = userEvent.setup();
      const refused = new ApiError(401, 'UNAUTHORIZED', 'Refused');
      const onBiometricSignIn = jest.fn<Props['onBiometricSignIn']>().mockRejectedValue(refused);
      const props = createProps({ biometricsEnabled: true, onBiometricSignIn });
      await renderScreen(<SupportScreen {...props} />);

      // Act
      await user.press(button('Blokir kartu di wondr'));

      // Assert
      expect(props.onSignInRequired).toHaveBeenCalledTimes(1);
    });

    test('does not open over the next screen when the user left Bantuan meanwhile', async () => {
      // Arrange
      const user = userEvent.setup();
      let signedIn = () => {};
      const onBiometricSignIn = jest.fn<Props['onBiometricSignIn']>()
        .mockReturnValue(new Promise(resolve => { signedIn = resolve; }));
      const props = createProps({ biometricsEnabled: true, onBiometricSignIn });
      const { rerender } = await renderScreen(<SupportScreen {...props} />);
      await user.press(button('Blokir kartu di wondr'));

      // Act
      await rerender(<SupportScreen {...props} focused={false} />);
      signedIn();
      await rerender(<SupportScreen {...props} focused={false} />);

      // Assert
      expect(onBiometricSignIn.mock.calls[0]?.[0].aborted).toBe(true);
      expect(props.onOpenCardSettings).not.toHaveBeenCalled();
    });
  });

  test('"Transfer gagal" opens the call about a failed transaction', async () => {
    // Arrange
    const user = userEvent.setup();
    const props = createProps();
    await renderScreen(<SupportScreen {...props} />);

    // Act
    await user.press(button('Transfer gagal'));

    // Assert
    expect(props.onOpenTransactionCall).toHaveBeenCalledTimes(1);
    expect(props.onOpenCall).not.toHaveBeenCalled();
  });

  test.each([[false, 'Cek laporan'], [true, 'Riwayat laporan']])('with signedIn %p the reports are called "%s"', async (signedIn, label) => {
    // Arrange
    const user = userEvent.setup();
    const props = createProps({ signedIn });
    await renderScreen(<SupportScreen {...props} />);

    // Act
    await user.press(button(label));

    // Assert
    expect(props.onOpenReports).toHaveBeenCalledTimes(1);
  });

  test('gives the number when WhatsApp cannot be opened', async () => {
    // Arrange
    const user = userEvent.setup();
    openURL.mockRejectedValue(new Error('not installed'));
    await renderScreen(<SupportScreen {...createProps()} />);

    // Act
    await user.press(button('WhatsApp BNI'));

    // Assert
    expect(screen.getByText('WhatsApp belum bisa dibuka. Coba lagi atau hubungi 08115881946.')).toBeTruthy();
  });
});
