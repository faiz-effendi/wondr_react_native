import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { act, cleanup, waitFor } from '@testing-library/react-native';
import type { CallOrigin } from '@/features/call';
import { fakeCall } from '@/testing/callState';
import { renderScreen } from '@/testing/renderScreen';
import { ticketNumber } from '@/testing/reports';
import GuestTicketSaver from '../GuestTicketSaver';

const mockCall = fakeCall();
const mockSave = jest.fn(async (_ticket: unknown) => undefined);
jest.mock('@/features/call', () => ({ useCall: () => mockCall }));
jest.mock('@/features/report', () => ({ saveTicketOptions: () => ({ mutationFn: (ticket: unknown) => mockSave(ticket) }) }));

const createReport = (n: number, origin: CallOrigin) => act(async () => {
  mockCall.onTicket.mock.calls[0]?.[0]({ ticketNumber: ticketNumber(n), subject: 'Kartu tertelan' }, origin);
});

beforeEach(async () => {
  jest.clearAllMocks();
  mockCall.onTicket.mockReturnValue(() => {});
  await renderScreen(<GuestTicketSaver />);
});

afterEach(async () => {
  await cleanup();
});

test('saves the number of a guest report', async () => {
  // Act
  await createReport(1, 'guest');

  // Assert
  await waitFor(() => expect(mockSave.mock.calls).toEqual([[{ ticketNumber: ticketNumber(1), status: 'CREATED' }]]));
});

test('does not save the number of a customer report, which every guest on this phone could see', async () => {
  // Act
  await createReport(1, 'customer');
  await createReport(2, 'guest');

  // Assert
  await waitFor(() => expect(mockSave.mock.calls).toEqual([[{ ticketNumber: ticketNumber(2), status: 'CREATED' }]]));
});
