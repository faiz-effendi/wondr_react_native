import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { cleanup, screen, userEvent, waitFor } from '@testing-library/react-native';
import { failure, mockFetch, success } from '@/testing/fetch';
import { renderScreen } from '@/testing/renderScreen';
import { reportDetail, ticketNumber } from '@/testing/reports';
import ReportLookupScreen from '../screens/reportLookupScreen';
import { deleteSavedTicket, listSavedTickets, saveTicket } from '../ticketHistoryApi';

// Firestore is covered by ticketHistory.test.ts.
jest.mock('../ticketHistoryApi', () => ({ listSavedTickets: jest.fn(), saveTicket: jest.fn(), deleteSavedTicket: jest.fn() }));

const PHONE = '081200000000';
const saved = jest.mocked(listSavedTickets);

let server = mockFetch();
const onBack = jest.fn();
const openScreen = () => renderScreen(<ReportLookupScreen onBack={onBack} />);
const button = (name: string) => screen.getByRole('button', { name });
const numberField = () => screen.getByLabelText('Nomor laporan');
const phoneField = () => screen.getByLabelText('Nomor HP');

async function fillForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(numberField(), ticketNumber(1));
  await user.type(phoneField(), PHONE);
}

beforeEach(() => {
  jest.clearAllMocks();
  saved.mockReset().mockResolvedValue([]);
  jest.mocked(saveTicket).mockResolvedValue(undefined);
  jest.mocked(deleteSavedTicket).mockResolvedValue(undefined);
  server = mockFetch();
});

afterEach(async () => {
  await cleanup();
});

describe('ReportLookupScreen', () => {
  describe('the form', () => {
    test('opened with a report number only needs the phone number', async () => {
      // Arrange
      const user = userEvent.setup();

      // Act
      await renderScreen(<ReportLookupScreen initialTicketNumber={ticketNumber(1)} onBack={onBack} />);

      // Assert
      expect(numberField()).toHaveDisplayValue(ticketNumber(1));
      expect(phoneField().props.autoFocus).toBe(true);

      // Act
      await user.type(phoneField(), PHONE);

      // Assert
      expect(button('Cek laporan')).toBeEnabled();
    });

    test('cannot be sent until both fields are filled', async () => {
      // Arrange
      const user = userEvent.setup();
      await openScreen();
      await user.type(numberField(), ticketNumber(1));
      expect(button('Cek laporan')).toBeDisabled();

      // Act
      await user.press(button('Cek laporan'));

      // Assert
      expect(server).not.toHaveBeenCalled();

      // Act
      await user.type(phoneField(), PHONE);

      // Assert
      expect(button('Cek laporan')).toBeEnabled();
    });

    test('does not accept spaces as a phone number', async () => {
      // Arrange
      const user = userEvent.setup();
      await openScreen();
      await user.type(numberField(), ticketNumber(1));

      // Act
      await user.type(phoneField(), '   ');

      // Assert
      expect(button('Cek laporan')).toBeDisabled();
    });
  });

  test('shows the report and saves its number, without the phone number', async () => {
    // Arrange
    const user = userEvent.setup();
    server.mockResolvedValueOnce(success(reportDetail(1, 'Kartu tertelan')));
    await openScreen();
    await fillForm(user);

    // Act
    await user.press(button('Cek laporan'));

    // Assert
    expect(await screen.findByText('Kartu tertelan')).toBeTruthy();
    expect(JSON.parse(String(server.mock.calls[0]?.[1]?.body))).toEqual({ ticketNumber: ticketNumber(1), phone: PHONE });
    expect(jest.mocked(saveTicket).mock.calls[0]?.[0]).toMatchObject({ ticketNumber: ticketNumber(1), status: 'CREATED' });
    expect(JSON.stringify(jest.mocked(saveTicket).mock.calls)).not.toContain(PHONE);
  });

  describe('when the lookup fails', () => {
    test('says that the report was not found, and lets the user change the number', async () => {
      // Arrange
      const user = userEvent.setup();
      server.mockResolvedValueOnce(failure(404));
      await openScreen();
      await fillForm(user);

      // Act
      await user.press(button('Cek laporan'));

      // Assert
      expect(await screen.findByText('Laporan tidak ditemukan')).toBeTruthy();

      // Act
      await user.press(button('Ubah nomor'));

      // Assert
      expect(screen.queryByText('Laporan tidak ditemukan')).toBeNull();
      expect(button('Cek laporan')).toBeEnabled();
    });

    test('points at the input when the server refuses it', async () => {
      // Arrange
      const user = userEvent.setup();
      server.mockResolvedValueOnce(failure(400));
      await openScreen();
      await fillForm(user);

      // Act
      await user.press(button('Cek laporan'));

      // Assert
      expect(await screen.findByText('Data laporan belum sesuai')).toBeTruthy();
    });

    test('keeps the form while offline, and "Coba lagi" finds the report', async () => {
      // Arrange
      const user = userEvent.setup();
      server
        .mockRejectedValueOnce(new TypeError('Network request failed'))
        .mockResolvedValueOnce(success(reportDetail(1, 'Kartu tertelan')));
      await openScreen();
      await fillForm(user);
      await user.press(button('Cek laporan'));
      expect(await screen.findByText('Laporan belum bisa dicek')).toBeTruthy();

      // Act
      await user.press(button('Coba lagi'));

      // Assert
      expect(await screen.findByText('Kartu tertelan')).toBeTruthy();
      expect(server).toHaveBeenCalledTimes(2);
    });

    test('waits as long as the server asks after too many tries', async () => {
      // Arrange
      const user = userEvent.setup();
      server.mockResolvedValueOnce(failure(429, 'RATE_LIMITED', { 'Retry-After': '1' }));
      await openScreen();
      await fillForm(user);

      // Act
      await user.press(button('Cek laporan'));

      // Assert
      expect(await screen.findByText('Terlalu banyak percobaan')).toBeTruthy();
      expect(button('Coba lagi')).toBeDisabled();
      await waitFor(() => expect(button('Coba lagi')).toBeEnabled(), { timeout: 3000 });
    });
  });

  describe('saved numbers', () => {
    beforeEach(() => {
      saved.mockResolvedValue([{ ticketNumber: ticketNumber(7), status: 'COMPLETED' }]);
    });

    test('fill in the field when one is picked', async () => {
      // Arrange
      const user = userEvent.setup();
      await openScreen();
      await user.press(numberField());

      // Act
      await user.press(await screen.findByRole('button', { name: `Pakai nomor ${ticketNumber(7)}, status Selesai` }));

      // Assert
      expect(screen.getByDisplayValue(ticketNumber(7))).toBeTruthy();
      expect(screen.queryByText('Nomor tersimpan')).toBeNull();
    });

    test('are only removed after a confirmation', async () => {
      // Arrange
      const user = userEvent.setup();
      await openScreen();
      await user.press(numberField());
      const remove = { name: `Hapus nomor ${ticketNumber(7)}` };
      await user.press(await screen.findByRole('button', remove));

      // Act
      await user.press(button('Batal'));

      // Assert
      expect(deleteSavedTicket).not.toHaveBeenCalled();

      // Act
      await user.press(screen.getByRole('button', remove));
      await user.press(button('Hapus'));

      // Assert
      await waitFor(() => expect(jest.mocked(deleteSavedTicket).mock.calls[0]?.[0]).toBe(ticketNumber(7)));
    });
  });
});
