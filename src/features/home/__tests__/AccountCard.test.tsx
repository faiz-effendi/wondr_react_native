import { afterEach, describe, expect, jest, test } from '@jest/globals';
import { cleanup, screen, userEvent } from '@testing-library/react-native';
import { renderScreen } from '@/testing/renderScreen';
import AccountCard from '../components/AccountCard';
import type { Account } from '../data';

const account: Account = {
  id: 'contoh', name: 'TAPLUS CONTOH', number: '0000000042', balance: 12_450_000, primary: true, color: '#FFFFFF', lightText: false,
};

afterEach(async () => {
  await cleanup();
});

describe('AccountCard', () => {
  test('hides the balance at first', async () => {
    // Act
    await renderScreen(<AccountCard account={account} variant="carousel" />);

    // Assert
    expect(screen.getByText('Rp********')).toBeTruthy();
    expect(screen.queryByText('Rp12.450.000')).toBeNull();
  });

  test('shows the balance after a tap on the eye, and hides it after the next one', async () => {
    // Arrange
    const user = userEvent.setup();
    await renderScreen(<AccountCard account={account} variant="carousel" />);

    // Act
    await user.press(screen.getByRole('button', { name: 'Show balance' }));

    // Assert
    expect(screen.getByText('Rp12.450.000')).toBeTruthy();

    // Act
    await user.press(screen.getByRole('button', { name: 'Hide balance' }));

    // Assert
    expect(screen.queryByText('Rp12.450.000')).toBeNull();
  });

  test('the eye does not open the account', async () => {
    // Arrange
    const user = userEvent.setup();
    const onPress = jest.fn();
    await renderScreen(<AccountCard account={account} variant="carousel" onPress={onPress} />);

    // Act
    await user.press(screen.getByRole('button', { name: 'Show balance' }));

    // Assert
    expect(onPress).not.toHaveBeenCalled();
  });
});
