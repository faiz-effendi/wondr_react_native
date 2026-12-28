import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { cleanup, screen, userEvent, waitFor } from '@testing-library/react-native';
import { failure, mockFetch, success } from '@/testing/fetch';
import { renderScreen } from '@/testing/renderScreen';
import { report, reportDetail, reportPage, ticketNumber } from '@/testing/reports';
import type { GetReportAccessToken } from '../api';
import ReportHistoryScreen from '../screens/reportHistoryScreen';

const LOAD_ERROR = 'Laporan belum bisa dimuat. Coba lagi sebentar.';

let server = mockFetch();
const onBack = jest.fn();
const onSessionExpired = jest.fn();
const getAccessToken = jest.fn<GetReportAccessToken>();

const openScreen = () =>
  renderScreen(<ReportHistoryScreen getAccessToken={getAccessToken} onBack={onBack} onSessionExpired={onSessionExpired} />);

beforeEach(() => {
  jest.clearAllMocks();
  getAccessToken.mockResolvedValue('fake-token');
  server = mockFetch();
});

afterEach(async () => {
  await cleanup();
});

describe('ReportHistoryScreen', () => {
  test('opened with a report number shows that report, and back goes to the list', async () => {
    // Arrange
    const user = userEvent.setup();
    server.mockImplementation(async input =>
      String(input).includes(`/${ticketNumber(2)}`)
        ? success(reportDetail(2, 'Saldo terpotong'))
        : success(reportPage(1, [report(1, 'Kartu tertelan'), report(2, 'Saldo terpotong')])));

    // Act
    await renderScreen(
      <ReportHistoryScreen
        getAccessToken={getAccessToken}
        initialTicketNumber={ticketNumber(2)}
        onBack={onBack}
        onSessionExpired={onSessionExpired}
      />,
    );

    // Assert
    expect(await screen.findByText('Progres penanganan')).toBeTruthy();

    // Act
    await user.press(screen.getByRole('button', { name: 'Kembali ke riwayat laporan' }));

    // Assert
    expect(screen.queryByText('Progres penanganan')).toBeNull();
    expect(screen.getByText('Kartu tertelan')).toBeTruthy();
    expect(onBack).not.toHaveBeenCalled();
  });

  describe('the list', () => {
    test('shows the reports of the customer, asked for with the access token', async () => {
      // Arrange
      server.mockResolvedValueOnce(success(reportPage(1, [report(1, 'Kartu tertelan'), report(2, 'Saldo terpotong')])));

      // Act
      await openScreen();

      // Assert
      expect(await screen.findByText('Kartu tertelan')).toBeTruthy();
      expect(screen.getByText('Saldo terpotong')).toBeTruthy();
      expect(new Headers(server.mock.calls[0]?.[1]?.headers).get('Authorization')).toBe('Bearer fake-token');
    });

    test('says so when there are no reports', async () => {
      // Arrange
      server.mockResolvedValueOnce(success(reportPage(1, [])));

      // Act
      await openScreen();

      // Assert
      expect(await screen.findByText('Belum ada laporan')).toBeTruthy();
      expect(screen.queryByText('Coba lagi')).toBeNull();
    });
  });

  describe('when the API fails', () => {
    test('shows an error, and "Coba lagi" loads the reports', async () => {
      // Arrange
      const user = userEvent.setup();
      server.mockResolvedValueOnce(failure(500)).mockResolvedValueOnce(success(reportPage(1, [report(1, 'Kartu tertelan')])));
      await openScreen();
      expect(await screen.findByText(LOAD_ERROR)).toBeTruthy();

      // Act
      await user.press(screen.getByRole('button', { name: 'Coba lagi' }));

      // Assert
      expect(await screen.findByText('Kartu tertelan')).toBeTruthy();
      expect(screen.queryByText(LOAD_ERROR)).toBeNull();
      expect(server).toHaveBeenCalledTimes(2);
    });

    test('shows the error again when the second try fails too', async () => {
      // Arrange
      const user = userEvent.setup();
      server.mockImplementation(async () => failure(500));
      await openScreen();
      await screen.findByText(LOAD_ERROR);

      // Act
      await user.press(screen.getByRole('button', { name: 'Coba lagi' }));

      // Assert
      await waitFor(() => expect(server).toHaveBeenCalledTimes(2));
      expect(await screen.findByText(LOAD_ERROR)).toBeTruthy();
    });

    test('names the connection when the phone is offline', async () => {
      // Arrange
      server.mockRejectedValueOnce(new TypeError('Network request failed'));

      // Act
      await openScreen();

      // Assert
      expect(await screen.findByText('Koneksi internet bermasalah. Periksa jaringanmu lalu coba lagi.')).toBeTruthy();
    });

    test('offers no second try when the customer has no access', async () => {
      // Arrange
      server.mockResolvedValueOnce(failure(403));

      // Act
      await openScreen();

      // Assert
      expect(await screen.findByText('Akses laporan tidak tersedia.')).toBeTruthy();
      expect(screen.queryByText('Coba lagi')).toBeNull();
    });

    test('asks to sign in again when the session has expired', async () => {
      // Arrange
      server.mockImplementation(async () => failure(401));

      // Act
      await openScreen();

      // Assert
      await waitFor(() => expect(onSessionExpired).toHaveBeenCalledTimes(1));
      expect(getAccessToken.mock.calls).toEqual([[], ['fake-token']]);
      expect(screen.queryByText(LOAD_ERROR)).toBeNull();
    });
  });

  describe('one report', () => {
    test('opens with its details, and back returns to the list', async () => {
      // Arrange
      const user = userEvent.setup();
      server
        .mockResolvedValueOnce(success(reportPage(1, [report(1, 'Kartu tertelan')])))
        .mockResolvedValueOnce(success(reportDetail(1, 'Kartu tertelan')));
      await openScreen();

      // Act
      await user.press(await screen.findByRole('button', { name: /^Kartu tertelan/ }));

      // Assert
      expect(await screen.findByText('Progres penanganan')).toBeTruthy();
      expect(screen.getByText('Laporan dibuat')).toBeTruthy();
      expect(String(server.mock.calls[1]?.[0])).toMatch(new RegExp(`/api/me/tickets/${ticketNumber(1)}$`));

      // Act
      await user.press(screen.getByRole('button', { name: 'Kembali ke riwayat laporan' }));

      // Assert
      expect(screen.queryByText('Progres penanganan')).toBeNull();
      expect(screen.getByText('Kartu tertelan')).toBeTruthy();
      expect(onBack).not.toHaveBeenCalled();
    });

    test('can be loaded again after a failure', async () => {
      // Arrange
      const user = userEvent.setup();
      server
        .mockResolvedValueOnce(success(reportPage(1, [report(1, 'Kartu tertelan')])))
        .mockResolvedValueOnce(failure(500))
        .mockResolvedValueOnce(success(reportDetail(1, 'Kartu tertelan')));
      await openScreen();
      await user.press(await screen.findByRole('button', { name: /^Kartu tertelan/ }));
      await screen.findByText(LOAD_ERROR);

      // Act
      await user.press(screen.getByRole('button', { name: 'Coba lagi' }));

      // Assert
      expect(await screen.findByText('Progres penanganan')).toBeTruthy();
    });
  });

  test('back on the list leaves the screen', async () => {
    // Arrange
    const user = userEvent.setup();
    server.mockResolvedValueOnce(success(reportPage(1, [])));
    await openScreen();
    await screen.findByText('Belum ada laporan');

    // Act
    await user.press(screen.getByRole('button', { name: 'Kembali ke Bantuan' }));

    // Assert
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
