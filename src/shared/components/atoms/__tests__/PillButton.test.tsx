import { afterEach, describe, expect, jest, test } from '@jest/globals';
import { cleanup, render, screen, userEvent } from '@testing-library/react-native';
import PillButton from '../PillButton';

afterEach(async () => {
  await cleanup();
});

describe('PillButton', () => {
  test('shows its label', async () => {
    // Arrange
    const label = 'Masuk';

    // Act
    await render(<PillButton label={label} onPress={jest.fn()} />);

    // Assert
    expect(screen.getByText('Masuk')).toBeTruthy();
  });

  test('calls onPress once when it is pressed', async () => {
    // Arrange
    const user = userEvent.setup();
    const onPress = jest.fn();
    await render(<PillButton label="Masuk" onPress={onPress} />);

    // Act
    await user.press(screen.getByText('Masuk'));

    // Assert
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test('ignores a press while it is disabled', async () => {
    // Arrange
    const user = userEvent.setup();
    const onPress = jest.fn();
    await render(<PillButton label="Masuk" onPress={onPress} disabled />);

    // Act
    await user.press(screen.getByText('Masuk'));

    // Assert
    expect(onPress).not.toHaveBeenCalled();
  });
});
