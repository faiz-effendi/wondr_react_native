import { afterEach, describe, expect, jest, test } from '@jest/globals';
import { act, cleanup, renderHook } from '@testing-library/react-native';
import useAsyncAction from '../useAsyncAction';

afterEach(async () => {
  await cleanup();
});

describe('useAsyncAction', () => {
  test('runs once when it is started twice, and is pending meanwhile', async () => {
    // Arrange
    let finish = () => {};
    const action = jest.fn(() => new Promise<void>(resolve => { finish = resolve; }));
    const { result } = await renderHook(() => useAsyncAction());

    // Act
    await act(async () => {
      void result.current.run(action, () => null);
      void result.current.run(action, () => null);
    });

    // Assert
    expect(action).toHaveBeenCalledTimes(1);
    expect(result.current.pending).toBe(true);

    // Act
    await act(async () => finish());

    // Assert
    expect(result.current.pending).toBe(false);
  });

  test('keeps the message of a failure until the next run', async () => {
    // Arrange
    const { result } = await renderHook(() => useAsyncAction());

    // Act
    await act(() => result.current.run(async () => { throw new Error('refused'); }, () => 'Coba lagi'));

    // Assert
    expect(result.current).toMatchObject({ error: 'Coba lagi', pending: false });

    // Act
    await act(() => result.current.run(async () => {}, () => null));

    // Assert
    expect(result.current.error).toBeNull();
  });
});
