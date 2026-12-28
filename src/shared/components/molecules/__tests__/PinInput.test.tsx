import { afterEach, describe, expect, jest, test } from '@jest/globals';
import { cleanup, screen, userEvent } from '@testing-library/react-native';
import { renderScreen } from '@/testing/renderScreen';
import PinInput from '../PinInput';

afterEach(async () => {
  await cleanup();
});

describe('PinInput', () => {
  test.each([
    ['only digits', '12a3-4', '1234'],
    ['at most six digits', '12345678', '123456'],
  ])('keeps %s', async (_what, pasted, pin) => {
    // Arrange
    const user = userEvent.setup();
    const onChange = jest.fn();
    await renderScreen(<PinInput value="" onChange={onChange} autoFocus={false} label="PIN baru" />);

    // Act
    await user.paste(screen.getByLabelText('PIN baru'), pasted);

    // Assert
    expect(onChange).toHaveBeenCalledWith(pin);
  });

  test('never shows the digits, and says what is wrong', async () => {
    // Act
    await renderScreen(<PinInput value="135790" onChange={jest.fn()} autoFocus={false} error="PIN tidak cocok" />);

    // Assert
    expect(screen.queryByText(/\d/)).toBeNull();
    expect(screen.getByLabelText('PIN').props.secureTextEntry).toBe(true);
    expect(screen.getByRole('alert')).toHaveTextContent('PIN tidak cocok');
  });
});
