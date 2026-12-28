import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { failure, mockFetch, success } from '@/testing/fetch';
import { report, reportDetail, reportPage, ticketNumber } from '@/testing/reports';
import { getCustomerReport, listCustomerReports, lookupReport } from '../api';
import type { GetReportAccessToken } from '../api';

let fetchMock = mockFetch();
const getToken = jest.fn<GetReportAccessToken>();
const list = (signal = new AbortController().signal) => listCustomerReports(1, 20, getToken, signal);
const open = () => getCustomerReport(ticketNumber(1), getToken, new AbortController().signal);

beforeEach(() => {
  fetchMock = mockFetch();
  getToken.mockReset().mockResolvedValue('fake-token');
});

describe('the reply of the server', () => {
  test('is accepted when it is complete', async () => {
    // Arrange
    const page = reportPage(1, [report(1)]);
    fetchMock.mockResolvedValueOnce(success(page)).mockResolvedValueOnce(success(reportDetail(1)));

    // Act & Assert
    await expect(list()).resolves.toEqual(page);
    await expect(open()).resolves.toEqual(reportDetail(1));
  });

  test.each([
    ['no page at all', null],
    ['another page than asked for', reportPage(2, [report(1)])],
    ['a negative total', { ...reportPage(1, []), total: -1 }],
    ['an unknown status', reportPage(1, [{ ...report(1), status: 'LOST' as 'CREATED' }])],
    ['a report without a number', reportPage(1, [{ ...report(1), ticketNumber: ' ' }])],
  ])('is refused for a list with %s', async (_what, data) => {
    // Arrange
    fetchMock.mockResolvedValue(success(data));

    // Act & Assert
    await expect(list()).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });
  });

  test.each([
    ['another report', reportDetail(2)],
    ['no events', report(1)],
    ['a broken event', { ...reportDetail(1), events: [{ type: 'CREATED' }] }],
  ])('is refused for a detail with %s', async (_what, data) => {
    // Arrange
    fetchMock.mockResolvedValue(success(data));

    // Act & Assert
    await expect(open()).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });
  });
});

describe('the access token', () => {
  test('is renewed once after a 401', async () => {
    // Arrange
    getToken.mockResolvedValueOnce('old-token').mockResolvedValueOnce('new-token');
    fetchMock.mockResolvedValueOnce(failure(401)).mockResolvedValueOnce(success(reportPage(1, [])));

    // Act
    await list();

    // Assert
    expect(getToken.mock.calls).toEqual([[], ['old-token']]);
    expect(new Headers(fetchMock.mock.calls[1]?.[1]?.headers).get('Authorization')).toBe('Bearer new-token');
  });

  test('is not asked for when the request was already cancelled', async () => {
    // Act & Assert
    await expect(list(AbortSignal.abort())).rejects.toThrow('Report request discarded');
    expect(getToken).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

test('a guest looks a report up with its number and phone number, without a token', async () => {
  // Arrange
  fetchMock.mockResolvedValue(success(reportDetail(1)));

  // Act
  await lookupReport(ticketNumber(1), '081200000000');

  // Assert
  const [, init] = fetchMock.mock.calls[0] ?? [];
  expect(init?.body).toBe(JSON.stringify({ ticketNumber: ticketNumber(1), phone: '081200000000' }));
  expect(new Headers(init?.headers).has('Authorization')).toBe(false);
});
