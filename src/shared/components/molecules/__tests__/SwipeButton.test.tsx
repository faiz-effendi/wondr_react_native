import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { cleanup, screen, userEvent, waitFor } from '@testing-library/react-native';
import { renderScreen } from '@/testing/renderScreen';
import SwipeButton from '../SwipeButton';

// The swipe itself needs a real finger. Its rules are in swipe.test.ts.
const onComplete = jest.fn();
const swipeButton = (disabled = false, completed = false) => (
  <SwipeButton
    label="Geser" disabledLabel="Pilih dulu" tapAgainLabel="Ketuk lagi" pendingLabel="Memproses…" icon="phone"
    disabled={disabled} completed={completed} onComplete={onComplete}
  />
);
const button = (name: string) => screen.getByRole('button', { name });

beforeEach(() => {
  onComplete.mockReset();
});

afterEach(async () => {
  await cleanup();
});

describe('SwipeButton', () => {
  test('one tap only asks for another one', async () => {
    // Arrange
    const user = userEvent.setup();
    await renderScreen(swipeButton());

    // Act
    await user.press(button('Geser'));

    // Assert
    expect(button('Ketuk lagi')).toBeTruthy();
    expect(onComplete).not.toHaveBeenCalled();
  });

  test('two taps complete it once', async () => {
    // Arrange
    const user = userEvent.setup();
    await renderScreen(swipeButton());

    // Act
    await user.press(button('Geser'));
    await user.press(button('Ketuk lagi'));

    // Assert
    await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(1), { timeout: 4000 });
    expect(button('Memproses…')).toBeTruthy();
  });

  test('says what is missing and does nothing while it is disabled', async () => {
    // Arrange
    const user = userEvent.setup();
    await renderScreen(swipeButton(true));

    // Act
    await user.press(button('Pilih dulu'));

    // Assert
    expect(button('Pilih dulu')).toBeDisabled();
    expect(screen.queryByText('Ketuk lagi')).toBeNull();
  });

  test('can be used again after it was completed', async () => {
    // Arrange
    const user = userEvent.setup();
    const { rerender } = await renderScreen(swipeButton());
    await user.press(button('Geser'));
    await user.press(button('Ketuk lagi'));
    await waitFor(() => expect(onComplete).toHaveBeenCalled(), { timeout: 4000 });

    // Act
    await rerender(swipeButton(false, true));
    await rerender(swipeButton(false, false));

    // Assert
    expect(button('Geser')).toBeEnabled();
  });
});
