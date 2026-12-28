import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { act, cleanup, renderHook } from '@testing-library/react-native';
import useCooldown from '../useCooldown';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(async () => {
  await cleanup();
  jest.useRealTimers();
});

const wait = (seconds: number) => act(async () => { jest.advanceTimersByTime(seconds * 1000); });

describe('useCooldown', () => {
  test('is active for the given number of seconds', async () => {
    // Arrange
    const { result } = await renderHook(() => useCooldown());
    expect(result.current.active).toBe(false);

    // Act
    await act(async () => result.current.start(30));
    await wait(29);

    // Assert
    expect(result.current.active).toBe(true);

    // Act
    await wait(1);

    // Assert
    expect(result.current.active).toBe(false);
  });

  test('starts again from the beginning', async () => {
    // Arrange
    const { result } = await renderHook(() => useCooldown());
    await act(async () => result.current.start(30));
    await wait(20);

    // Act
    await act(async () => result.current.start(30));
    await wait(20);

    // Assert
    expect(result.current.active).toBe(true);
  });
});
