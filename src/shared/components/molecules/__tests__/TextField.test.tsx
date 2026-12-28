import { afterEach, describe, expect, jest, test } from '@jest/globals';
import { cleanup, screen, userEvent } from '@testing-library/react-native';
import { renderScreen } from '@/testing/renderScreen';
import TextField from '../TextField';

afterEach(async () => {
  await cleanup();
});

describe('TextField', () => {
  test('is found by its label, shows its hint and passes on what is typed', async () => {
    // Arrange
    const user = userEvent.setup();
    const onChangeText = jest.fn();
    await renderScreen(<TextField label="Nomor HP" helperText="Contoh: 0812" onChangeText={onChangeText} />);

    // Act
    await user.type(screen.getByLabelText('Nomor HP'), '08');

    // Assert
    expect(onChangeText).toHaveBeenLastCalledWith('08');
    expect(screen.getByText('Contoh: 0812')).toBeTruthy();
  });

  test('cannot be changed while it is locked', async () => {
    // Arrange
    const user = userEvent.setup();
    const onChangeText = jest.fn();
    await renderScreen(<TextField label="Nomor HP" editable={false} onChangeText={onChangeText} />);

    // Act
    await user.type(screen.getByLabelText('Nomor HP'), '08');

    // Assert
    expect(onChangeText).not.toHaveBeenCalled();
  });

  test('has no eye when the text is not secret', async () => {
    // Act
    await renderScreen(<TextField label="Nomor HP" />);

    // Assert
    expect(screen.queryByRole('button')).toBeNull();
  });

  test('hides a secret until the eye is tapped, and hides it again after the next tap', async () => {
    // Arrange
    const user = userEvent.setup();
    await renderScreen(<TextField label="Kata sandi" secureTextEntry value="fake-password" />);
    const isHidden = () => screen.getByLabelText('Kata sandi').props.secureTextEntry;
    expect(isHidden()).toBe(true);

    // Act
    await user.press(screen.getByRole('button', { name: 'Tampilkan kata sandi' }));

    // Assert
    expect(isHidden()).toBe(false);
    expect(screen.getByLabelText('Kata sandi')).toHaveDisplayValue('fake-password');

    // Act
    await user.press(screen.getByRole('button', { name: 'Sembunyikan kata sandi' }));

    // Assert
    expect(isHidden()).toBe(true);
  });
});
