import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { cleanup, screen, userEvent } from '@testing-library/react-native';
import * as Clipboard from 'expo-clipboard';
import { callerCall, fakeCall } from '@/testing/callState';
import { renderScreen } from '@/testing/renderScreen';
import { ticketNumber } from '@/testing/reports';
import { useCall } from '../CallContext';
import CallScreen from '../screens/callScreen';
import type { CallState } from '../types';

// The call itself is covered by callController.test.ts.
jest.mock('../CallContext', () => ({ useCall: jest.fn() }));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn() }));

const onExit = jest.fn();
const button = (name: string) => screen.getByRole('button', { name });
const ongoing = callerCall({ status: 'ONGOING', callReason: 'FAILED_TRANSACTION' });

/** Opens the screen while the call is in this state, and returns the actions of the call. */
async function openScreen(state: Partial<CallState>) {
  const call = fakeCall({ mediaState: 'connected', ...state });
  jest.mocked(useCall).mockReturnValue(call);
  await renderScreen(<CallScreen onExit={onExit} returnPlace="Bantuan" exitLabel="Kembali ke Bantuan" />);
  return call;
}

beforeEach(() => {
  jest.clearAllMocks();
});

afterEach(async () => {
  await cleanup();
});

describe('CallScreen', () => {
  describe('during the call', () => {
    test('shows that the call is connected, and what it is about', async () => {
      // Act
      await openScreen({ call: ongoing });

      // Assert
      expect(screen.getByText('Panggilan terhubung')).toBeTruthy();
      expect(screen.getByLabelText('Keperluan: Transaksi gagal')).toBeTruthy();
    });

    test('the buttons mute, switch the speaker and end the call', async () => {
      // Arrange
      const user = userEvent.setup();
      const call = await openScreen({ call: ongoing });

      // Act
      await user.press(button('Bisukan mikrofon'));
      await user.press(button('Speaker'));
      await user.press(button('Akhiri Panggilan'));

      // Assert
      expect(call.setMuted.mock.calls).toEqual([[true]]);
      expect(call.toggleSpeaker).toHaveBeenCalledTimes(1);
      expect(call.hangUp).toHaveBeenCalledTimes(1);
    });

    test('turns the microphone on again when it is muted', async () => {
      // Arrange
      const user = userEvent.setup();
      const call = await openScreen({ call: ongoing, muted: true });

      // Act
      await user.press(button('Bisukan mikrofon'));

      // Assert
      expect(call.setMuted.mock.calls).toEqual([[false]]);
    });

    test('cannot be muted before the audio is there', async () => {
      // Act
      await openScreen({ call: ongoing, mediaState: 'connecting' });

      // Assert
      expect(button('Bisukan mikrofon')).toBeDisabled();
    });

    test('says that the audio is being restored, and that the agent lost the connection', async () => {
      // Act
      await openScreen({
        call: ongoing, mediaState: 'reconnecting',
        agentConnection: { role: 'AGENT', signaling: 'DISCONNECTED', media: 'UNKNOWN' },
      });

      // Assert
      expect(screen.getByText('Menyambungkan ulang…')).toBeTruthy();
      expect(screen.getByText('Koneksi CS terputus, menunggu tersambung kembali…')).toBeTruthy();
    });

    test.each([['Setuju', 'GIVEN'], ['Tolak', 'DECLINED']])('the answer "%s" about the recording is sent as %s', async (label, decision) => {
      // Arrange
      const user = userEvent.setup();
      const consentPrompt = { textVersion: '1', textBody: 'Panggilan ini direkam.', textHash: 'fake-hash', nonce: 'fake-nonce' };
      const call = await openScreen({ call: ongoing, consentPrompt });
      expect(screen.getByText('Panggilan ini direkam.')).toBeTruthy();

      // Act
      await user.press(button(label));

      // Assert
      expect(call.answerConsent.mock.calls).toEqual([[decision]]);
    });
  });

  describe('after the call', () => {
    const ended = { phase: 'ended', call: callerCall({ status: 'ENDED' }), answeredLocalAt: 0, endedLocalAt: 65_000 } as const;

    test('shows how long it took, and leaves', async () => {
      // Arrange
      const user = userEvent.setup();
      await openScreen(ended);
      expect(screen.getByText('Panggilan selesai')).toBeTruthy();
      expect(screen.getByLabelText('Durasi: 01:05')).toBeTruthy();

      // Act
      await user.press(button('Kembali ke Bantuan'));

      // Assert
      expect(onExit).toHaveBeenCalledTimes(1);
    });

    test('shows the report number, which can be copied', async () => {
      // Arrange
      const user = userEvent.setup();
      jest.mocked(Clipboard.setStringAsync).mockResolvedValue(true);
      await openScreen({ ...ended, ticket: { ticketNumber: ticketNumber(1), subject: 'Contoh' } });
      expect(screen.getByText(ticketNumber(1))).toBeTruthy();

      // Act
      await user.press(button(`Salin nomor laporan ${ticketNumber(1)}`));

      // Assert
      expect(Clipboard.setStringAsync).toHaveBeenCalledWith(ticketNumber(1));
      expect(screen.getByText('Nomor laporan tersalin')).toBeTruthy();
    });

    test('says that the number could not be copied', async () => {
      // Arrange
      const user = userEvent.setup();
      jest.mocked(Clipboard.setStringAsync).mockRejectedValue(new Error('no clipboard'));
      await openScreen({ ...ended, ticket: { ticketNumber: ticketNumber(1), subject: 'Contoh' } });

      // Act
      await user.press(button(`Salin nomor laporan ${ticketNumber(1)}`));

      // Assert
      expect(screen.getByText('Gagal menyalin, coba lagi')).toBeTruthy();
    });

    test('shows that the agent blocked the card', async () => {
      // Act
      await openScreen({ ...ended, cardBlocked: { maskedNumber: '•••• 0000', blockRef: 'BLK-0', blockedAt: '2026-12-01T00:00:00.000Z' } });

      // Assert
      expect(screen.getByLabelText('Status kartu: Diblokir')).toBeTruthy();
    });

    test('says so when the connection was lost', async () => {
      // Act
      await openScreen({ ...ended, call: callerCall({ status: 'FAILED' }) });

      // Assert
      expect(screen.getByText('Panggilan terputus')).toBeTruthy();
      expect(screen.getByText('Koneksi ke CS terputus. Kamu bisa menelepon lagi dari Bantuan.')).toBeTruthy();
    });
  });
});
