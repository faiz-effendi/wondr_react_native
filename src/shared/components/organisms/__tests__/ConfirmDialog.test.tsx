import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { cleanup, screen, userEvent } from '@testing-library/react-native';
import { renderScreen } from '@/testing/renderScreen';
import ConfirmDialog from '../ConfirmDialog';

const onConfirm = jest.fn();
const onCancel = jest.fn();
const dialog = (visible: boolean) => (
  <ConfirmDialog visible={visible} title="Hapus laporan?" message="Tidak bisa dibatalkan." confirmLabel="Hapus" onConfirm={onConfirm} onCancel={onCancel} />
);

beforeEach(() => {
  onConfirm.mockReset();
  onCancel.mockReset();
});

afterEach(async () => {
  await cleanup();
});

describe('ConfirmDialog', () => {
  test('shows the question only while it is open', async () => {
    // Arrange
    const { rerender } = await renderScreen(dialog(false));
    expect(screen.queryByText('Hapus laporan?')).toBeNull();

    // Act
    await rerender(dialog(true));

    // Assert
    expect(screen.getByRole('header', { name: 'Hapus laporan?' })).toBeTruthy();
    expect(screen.getByText('Tidak bisa dibatalkan.')).toBeTruthy();
  });

  test('confirms', async () => {
    // Arrange
    const user = userEvent.setup();
    await renderScreen(dialog(true));

    // Act
    await user.press(screen.getByRole('button', { name: 'Hapus' }));

    // Assert
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
  });

  test('cancels', async () => {
    // Arrange
    const user = userEvent.setup();
    await renderScreen(dialog(true));

    // Act
    await user.press(screen.getByRole('button', { name: 'Batal' }));

    // Assert
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
