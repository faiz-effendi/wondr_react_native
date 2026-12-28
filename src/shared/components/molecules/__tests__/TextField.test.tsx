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
});
