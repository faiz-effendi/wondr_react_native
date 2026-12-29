import type { ComponentProps } from 'react';
import { afterEach, describe, expect, jest, test } from '@jest/globals';
import { cleanup, screen, userEvent } from '@testing-library/react-native';
import { ApiError } from '@/lib/http/httpClient';
import { renderScreen as renderInApp } from '@/testing/renderScreen';
import SignInScreen from '../screens/signInScreen';
import { BiometricVerificationError } from '../services/biometricVault';

type Props = ComponentProps<typeof SignInScreen>;

/** The callbacks of the screen. By default every request succeeds, on a phone without biometrics. */
function createProps(overrides: Partial<Props> = {}): Props {
  return {
    canEnableBiometrics: false,
    biometricsEnabled: false,
    onSignIn: jest.fn<Props['onSignIn']>().mockResolvedValue(undefined),
    onBiometricSignIn: jest.fn<Props['onBiometricSignIn']>().mockResolvedValue(undefined),
    onEnableBiometrics: jest.fn<Props['onEnableBiometrics']>().mockResolvedValue(undefined),
    onDone: jest.fn(),
    onBack: jest.fn(),
    onHelp: jest.fn(),
    ...overrides,
  };
}

const renderScreen = (props: Props) => renderInApp(<SignInScreen {...props} />);

/** The title and the button can have the same text, so buttons are found by their role. */
const button = (name: string) => screen.getByRole('button', { name });

async function fillForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Nomor HP'), '081200000000');
  await user.clear(screen.getByLabelText('Kata sandi')); // the demo build fills it in
  await user.type(screen.getByLabelText('Kata sandi'), 'fake-password');
}

afterEach(async () => {
  await cleanup();
});

describe('SignInScreen', () => {
  describe('password form', () => {
    test('shows both fields', async () => {
      // Arrange
      const props = createProps();

      // Act
      await renderScreen(props);

      // Assert
      expect(screen.getByText('Nomor HP')).toBeTruthy();
      expect(screen.getByText('Kata sandi')).toBeTruthy();
      expect(screen.queryByText('Masuk dengan biometrik')).toBeNull();
    });

    test('can show the password, without signing in', async () => {
      // Arrange
      const user = userEvent.setup();
      const props = createProps();
      await renderScreen(props);
      await fillForm(user);
      expect(screen.getByLabelText('Kata sandi').props.secureTextEntry).toBe(true);

      // Act
      await user.press(button('Tampilkan kata sandi'));

      // Assert
      expect(screen.getByLabelText('Kata sandi').props.secureTextEntry).toBe(false);
      expect(screen.getByLabelText('Kata sandi')).toHaveDisplayValue('fake-password');
      expect(props.onSignIn).not.toHaveBeenCalled();
    });

    test('does not sign in while the form is empty', async () => {
      // Arrange
      const user = userEvent.setup();
      const props = createProps();
      await renderScreen(props);

      // Act
      await user.press(button('Masuk'));

      // Assert
      expect(props.onSignIn).not.toHaveBeenCalled();
    });

    test('signs in with the typed credentials and opens the dashboard', async () => {
      // Arrange
      const user = userEvent.setup();
      const props = createProps();
      await renderScreen(props);
      await fillForm(user);

      // Act
      await user.press(button('Masuk'));

      // Assert
      expect(props.onSignIn).toHaveBeenCalledWith({ phone: '081200000000', password: 'fake-password' });
      expect(props.onDone).toHaveBeenCalledTimes(1);
    });

    test('shows an error and stays on the form when the credentials are wrong', async () => {
      // Arrange
      const user = userEvent.setup();
      const refused = new ApiError(401, 'INVALID_CREDENTIALS', 'Refused');
      const props = createProps({ onSignIn: jest.fn<Props['onSignIn']>().mockRejectedValue(refused) });
      await renderScreen(props);
      await fillForm(user);

      // Act
      await user.press(button('Masuk'));

      // Assert
      expect(screen.getByText('Nomor HP atau kata sandi salah.')).toBeTruthy();
      expect(props.onDone).not.toHaveBeenCalled();
    });
  });

  describe('demo accounts', () => {
    test('fills in the password, and shows no numbers before the phone field is tapped', async () => {
      // Arrange
      const props = createProps();

      // Act
      await renderScreen(props);

      // Assert
      expect(screen.getByLabelText('Kata sandi')).toHaveDisplayValue('password123');
      expect(screen.queryByText('Akun demo')).toBeNull();
    });

    test('offers the three numbers when the phone field is tapped', async () => {
      // Arrange
      const user = userEvent.setup();
      await renderScreen(createProps());

      // Act
      await user.press(screen.getByLabelText('Nomor HP'));

      // Assert
      expect(button('Pakai nomor 080000000001')).toBeTruthy();
      expect(button('Pakai nomor 080000000003')).toBeTruthy();
      expect(button('Pakai nomor 080000000005')).toBeTruthy();
    });

    test('signs in with the chosen number, without typing', async () => {
      // Arrange
      const user = userEvent.setup();
      const props = createProps();
      await renderScreen(props);
      await user.press(screen.getByLabelText('Nomor HP'));

      // Act
      await user.press(button('Pakai nomor 080000000003'));
      const listClosed = screen.queryByText('Akun demo') === null;
      await user.press(button('Masuk'));

      // Assert
      expect(listClosed).toBe(true);
      expect(props.onSignIn).toHaveBeenCalledWith({ phone: '080000000003', password: 'password123' });
    });

    test('puts the demo password back when a number is chosen after typing another one', async () => {
      // Arrange
      const user = userEvent.setup();
      await renderScreen(createProps());
      await fillForm(user);
      await user.press(screen.getByLabelText('Nomor HP'));

      // Act
      await user.press(button('Pakai nomor 080000000001'));

      // Assert
      expect(screen.getByLabelText('Nomor HP')).toHaveDisplayValue('080000000001');
      expect(screen.getByLabelText('Kata sandi')).toHaveDisplayValue('password123');
    });
  });

  describe('enabling biometrics after a password sign-in', () => {
    test('offers biometrics before the dashboard', async () => {
      // Arrange
      const user = userEvent.setup();
      const props = createProps({ canEnableBiometrics: true });
      await renderScreen(props);
      await fillForm(user);

      // Act
      await user.press(button('Masuk'));

      // Assert
      expect(screen.getByText('Masuk lebih cepat dengan biometrik di perangkat ini.')).toBeTruthy();
      expect(props.onDone).not.toHaveBeenCalled();
    });

    test('"Aktifkan biometrik" enables it and opens the dashboard', async () => {
      // Arrange
      const user = userEvent.setup();
      const props = createProps({ canEnableBiometrics: true });
      await renderScreen(props);
      await fillForm(user);
      await user.press(button('Masuk'));

      // Act
      await user.press(button('Aktifkan biometrik'));

      // Assert
      expect(props.onEnableBiometrics).toHaveBeenCalledTimes(1);
      expect(props.onDone).toHaveBeenCalledTimes(1);
    });

    test('"Nanti saja" opens the dashboard without enabling it', async () => {
      // Arrange
      const user = userEvent.setup();
      const props = createProps({ canEnableBiometrics: true });
      await renderScreen(props);
      await fillForm(user);
      await user.press(button('Masuk'));

      // Act
      await user.press(screen.getByText('Nanti saja'));

      // Assert
      expect(props.onEnableBiometrics).not.toHaveBeenCalled();
      expect(props.onDone).toHaveBeenCalledTimes(1);
    });
  });

  describe('biometric sign-in', () => {
    test('asks for the fingerprint as soon as the screen opens', async () => {
      // Arrange
      const props = createProps({ canEnableBiometrics: true, biometricsEnabled: true });

      // Act
      await renderScreen(props);

      // Assert
      expect(props.onBiometricSignIn).toHaveBeenCalledTimes(1);
      expect(props.onDone).toHaveBeenCalledTimes(1);
    });

    test('can be tried again after the fingerprint was cancelled', async () => {
      // Arrange
      const user = userEvent.setup();
      const onBiometricSignIn = jest.fn<Props['onBiometricSignIn']>()
        .mockRejectedValueOnce(new BiometricVerificationError('user_cancel'))
        .mockResolvedValueOnce(undefined);
      const props = createProps({ canEnableBiometrics: true, biometricsEnabled: true, onBiometricSignIn });
      await renderScreen(props);
      expect(props.onDone).not.toHaveBeenCalled();

      // Act
      await user.press(screen.getByText('Masuk dengan biometrik'));

      // Assert
      expect(onBiometricSignIn).toHaveBeenCalledTimes(2);
      expect(props.onDone).toHaveBeenCalledTimes(1);
    });
  });
});
