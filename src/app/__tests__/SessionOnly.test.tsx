import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { useIsFocused } from '@react-navigation/native';
import { act, cleanup, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { useAuthStore } from '@/features/auth';
import { renderScreen } from '@/testing/renderScreen';
import SessionOnly from '../navigation/SessionOnly';

jest.mock('@react-navigation/native', () => ({ useIsFocused: jest.fn() }));

const visible = jest.mocked(useIsFocused);
const { setAuth } = useAuthStore.getState();
const onSignedOut = jest.fn();
const guarded = () => <SessionOnly onSignedOut={onSignedOut}><Text>Data nasabah</Text></SessionOnly>;

beforeEach(() => {
  onSignedOut.mockReset();
  visible.mockReturnValue(true);
  setAuth({ signedIn: true });
});

afterEach(async () => {
  await cleanup();
  setAuth({ signedIn: false });
});

describe('SessionOnly', () => {
  test('shows the screen during a session', async () => {
    // Act
    await renderScreen(guarded());

    // Assert
    expect(screen.getByText('Data nasabah')).toBeTruthy();
    expect(onSignedOut).not.toHaveBeenCalled();
  });

  test('hides the screen and leaves it when the session ends', async () => {
    // Arrange
    await renderScreen(guarded());

    // Act
    await act(async () => setAuth({ signedIn: false }));

    // Assert
    expect(screen.queryByText('Data nasabah')).toBeNull();
    expect(onSignedOut).toHaveBeenCalledTimes(1);
  });

  test('a covered screen is hidden too, but waits with leaving until it is visible', async () => {
    // Arrange
    visible.mockReturnValue(false);
    const { rerender } = await renderScreen(guarded());

    // Act
    await act(async () => setAuth({ signedIn: false }));

    // Assert
    expect(screen.queryByText('Data nasabah')).toBeNull();
    expect(onSignedOut).not.toHaveBeenCalled();

    // Act
    visible.mockReturnValue(true);
    await rerender(guarded());

    // Assert
    expect(onSignedOut).toHaveBeenCalledTimes(1);
  });
});
