import { afterEach, describe, expect, test } from '@jest/globals';
import { cleanup, renderHook } from '@testing-library/react-native';
import useAbortableRequest from '../useAbortableRequest';

afterEach(async () => {
  await cleanup();
});

describe('useAbortableRequest', () => {
  test('a new request cancels the one before', async () => {
    // Arrange
    const { result } = await renderHook(() => useAbortableRequest());
    const first = result.current.next();

    // Act
    const second = result.current.next();

    // Assert
    expect(first.aborted).toBe(true);
    expect(second.aborted).toBe(false);
  });

  test('a cancelled request that finishes late does not end the new one', async () => {
    // Arrange
    const { result } = await renderHook(() => useAbortableRequest());
    const first = result.current.next();
    const second = result.current.next();

    // Act
    result.current.done(first);

    // Assert
    expect(result.current.isActive()).toBe(true);

    // Act
    result.current.done(second);

    // Assert
    expect(result.current.isActive()).toBe(false);
  });

  test('closing the screen cancels the request', async () => {
    // Arrange
    const { result, unmount } = await renderHook(() => useAbortableRequest());
    const signal = result.current.next();

    // Act
    await unmount();

    // Assert
    expect(signal.aborted).toBe(true);
  });
});
