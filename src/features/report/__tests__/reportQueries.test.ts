import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { InfiniteQueryObserver, QueryClient } from '@tanstack/react-query';
import { ApiError, apiRequest } from '@/lib/http/httpClient';
import { report, reportPage as page, ticketNumber as ticket } from '@/testing/reports';
import type { GetReportAccessToken } from '../api';
import { reportDetailOptions, reportKeys, reportListOptions } from '../reportQueries';

jest.mock('@/lib/http/httpClient', () => ({
  ...jest.requireActual<typeof import('@/lib/http/httpClient')>('@/lib/http/httpClient'),
  apiRequest: jest.fn(),
}));

const request = jest.mocked(apiRequest);
const getAccessToken = jest.fn<GetReportAccessToken>();
let client = new QueryClient();

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => report(from + i));

/** Opens the list like the screen does, and returns what it shows. */
async function openList() {
  const observer = new InfiniteQueryObserver(client, reportListOptions(getAccessToken));
  const close = observer.subscribe(() => undefined);
  await jest.advanceTimersByTimeAsync(0);
  return { observer, close, tickets: () => observer.getCurrentResult().data?.map(item => item.ticketNumber) };
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.resetAllMocks();
  getAccessToken.mockImplementation(async rejected => (rejected ? 'access-2' : 'access-1'));
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
});

afterEach(() => {
  client.clear();
  jest.useRealTimers();
});

describe('report list', () => {
  test('is shown again without a request for one minute, then updated in the background', async () => {
    // Arrange
    request.mockResolvedValueOnce(page(1, [report(1)]));
    const first = await openList();
    first.close();

    await jest.advanceTimersByTimeAsync(59_000);

    // Act
    const second = await openList();

    // Assert
    expect(second.tickets()).toEqual([ticket(1)]);
    expect(request).toHaveBeenCalledTimes(1);

    // Arrange
    second.close();
    await jest.advanceTimersByTimeAsync(2_000);
    request.mockResolvedValueOnce(page(1, [report(2), report(1)]));

    // Act
    const observer = new InfiniteQueryObserver(client, reportListOptions(getAccessToken));
    const close = observer.subscribe(() => undefined);

    // Assert
    expect(observer.getCurrentResult()).toMatchObject({ isFetching: true, isPending: false });

    // Act
    await jest.advanceTimersByTimeAsync(0);

    // Assert
    expect(observer.getCurrentResult().data?.map(item => item.ticketNumber)).toEqual([ticket(2), ticket(1)]);
    expect(request).toHaveBeenCalledTimes(2);
    close();
  });

  test('loads page after page, shows a moved report once and stops at the last page', async () => {
    // Arrange
    request.mockResolvedValueOnce(page(1, range(1, 20), 22)).mockResolvedValueOnce(page(2, range(20, 21), 22));

    // Act
    const { observer, tickets, close } = await openList();

    // Assert
    expect(observer.getCurrentResult().hasNextPage).toBe(true);

    // Act
    void observer.fetchNextPage();
    await jest.advanceTimersByTimeAsync(0);

    // Assert
    expect(request).toHaveBeenLastCalledWith('/api/me/tickets?page=2&pageSize=20', { token: 'access-1' });
    expect(tickets()).toEqual(range(1, 21).map(item => item.ticketNumber));
    expect(observer.getCurrentResult().hasNextPage).toBe(false);
    close();
  });

  test('keeps the old list when an update fails', async () => {
    // Arrange
    request.mockResolvedValueOnce(page(1, [report(1)]));
    const { observer, tickets, close } = await openList();
    request.mockRejectedValueOnce(new ApiError(0, 'NETWORK_ERROR', 'Network request failed'));

    // Act
    await client.invalidateQueries({ queryKey: reportKeys.all });

    // Assert
    expect(tickets()).toEqual([ticket(1)]);
    expect(observer.getCurrentResult().isRefetchError).toBe(true);
    close();
  });
});

describe('errors', () => {
  test('tries a rejected access token once more with a new one', async () => {
    // Arrange
    const unauthorized = new ApiError(401, 'UNAUTHORIZED', 'Refused');
    request.mockRejectedValue(unauthorized);

    // Act
    const { observer, close } = await openList();

    // Assert
    expect(request.mock.calls.map(([, options]) => options?.token)).toEqual(['access-1', 'access-2']);
    expect(observer.getCurrentResult().error).toBe(unauthorized);
    close();
  });

  test('does not repeat other failures by itself', async () => {
    // Arrange
    request.mockRejectedValue(new ApiError(500, 'INTERNAL', 'Broken'));
    const { observer, close } = await openList();

    // Act
    await jest.advanceTimersByTimeAsync(60_000);

    // Assert
    expect(request).toHaveBeenCalledTimes(1);
    expect(observer.getCurrentResult().isLoadingError).toBe(true);
    close();
  });
});

describe('report detail', () => {
  test('is kept per report', async () => {
    // Arrange
    const detail = (n: number) => ({ ...report(n), events: [] });
    request.mockResolvedValueOnce(detail(1)).mockResolvedValueOnce(detail(2));
    await client.fetchQuery(reportDetailOptions(ticket(1), getAccessToken));
    await client.fetchQuery(reportDetailOptions(ticket(2), getAccessToken));

    // Act & Assert
    await expect(client.fetchQuery(reportDetailOptions(ticket(1), getAccessToken))).resolves.toEqual(detail(1));
    expect(request).toHaveBeenCalledTimes(2);
  });

  test('is loaded again after the reports were marked as outdated', async () => {
    // Arrange
    request.mockResolvedValue({ ...report(1), events: [] });
    await client.fetchQuery(reportDetailOptions(ticket(1), getAccessToken));
    await client.invalidateQueries({ queryKey: reportKeys.all });

    // Act
    await client.fetchQuery(reportDetailOptions(ticket(1), getAccessToken));

    // Assert
    expect(request).toHaveBeenCalledTimes(2);
  });
});
