import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { InfiniteQueryObserver, QueryClient } from '@tanstack/react-query';
import { ApiError, apiRequest } from '@/lib/http/httpClient';
import type { GetReportAccessToken, ReportSummary } from '../api';
import { reportDetailOptions, reportKeys, reportListOptions } from '../reportQueries';

jest.mock('@/lib/http/httpClient', () => ({
  ...jest.requireActual<typeof import('@/lib/http/httpClient')>('@/lib/http/httpClient'),
  apiRequest: jest.fn(),
}));

const request = jest.mocked(apiRequest);
const getAccessToken = jest.fn<GetReportAccessToken>();
let client = new QueryClient();

const ticket = (n: number) => `TKT-00000000-${String(n).padStart(4, '0')}`;

function report(n: number, subject = `Laporan ${n}`): ReportSummary {
  return {
    ticketNumber: ticket(n), subject, category: 'GENERAL', status: 'CREATED', stage: 1, stageLabel: 'Dibuat',
    needsAction: false, slaDueAt: null, resolutionNotes: null,
    createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z',
  };
}
const page = (number: number, items: ReportSummary[], total = items.length) => ({ items, page: number, pageSize: 20, total });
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
  it('is shown again without a request for one minute, then updated in the background', async () => {
    request.mockResolvedValueOnce(page(1, [report(1)]));
    const first = await openList();
    first.close();

    await jest.advanceTimersByTimeAsync(59_000);
    const second = await openList();
    expect(second.tickets()).toEqual([ticket(1)]);
    expect(request).toHaveBeenCalledTimes(1);
    second.close();

    await jest.advanceTimersByTimeAsync(2_000);
    request.mockResolvedValueOnce(page(1, [report(2), report(1)]));
    const observer = new InfiniteQueryObserver(client, reportListOptions(getAccessToken));
    const close = observer.subscribe(() => undefined);
    expect(observer.getCurrentResult()).toMatchObject({ isFetching: true, isPending: false });
    await jest.advanceTimersByTimeAsync(0);
    expect(observer.getCurrentResult().data?.map(item => item.ticketNumber)).toEqual([ticket(2), ticket(1)]);
    expect(request).toHaveBeenCalledTimes(2);
    close();
  });

  it('loads page after page, shows a moved report once and stops at the last page', async () => {
    request.mockResolvedValueOnce(page(1, range(1, 20), 22)).mockResolvedValueOnce(page(2, range(20, 21), 22));
    const { observer, tickets, close } = await openList();
    expect(observer.getCurrentResult().hasNextPage).toBe(true);
    void observer.fetchNextPage();
    await jest.advanceTimersByTimeAsync(0);
    expect(request).toHaveBeenLastCalledWith('/api/me/tickets?page=2&pageSize=20', { token: 'access-1' });
    expect(tickets()).toEqual(range(1, 21).map(item => item.ticketNumber));
    expect(observer.getCurrentResult().hasNextPage).toBe(false);
    close();
  });

  it('keeps the old list when an update fails', async () => {
    request.mockResolvedValueOnce(page(1, [report(1)]));
    const { observer, tickets, close } = await openList();
    request.mockRejectedValueOnce(new ApiError(0, 'NETWORK_ERROR', 'Network request failed'));
    await client.invalidateQueries({ queryKey: reportKeys.all });
    expect(tickets()).toEqual([ticket(1)]);
    expect(observer.getCurrentResult().isRefetchError).toBe(true);
    close();
  });
});

describe('errors', () => {
  it('tries a rejected access token once more with a new one', async () => {
    const unauthorized = new ApiError(401, 'UNAUTHORIZED', 'Refused');
    request.mockRejectedValue(unauthorized);
    const { observer, close } = await openList();
    expect(request.mock.calls.map(([, options]) => options?.token)).toEqual(['access-1', 'access-2']);
    expect(observer.getCurrentResult().error).toBe(unauthorized);
    close();
  });

  it('does not repeat other failures by itself', async () => {
    request.mockRejectedValue(new ApiError(500, 'INTERNAL', 'Broken'));
    const { observer, close } = await openList();
    await jest.advanceTimersByTimeAsync(60_000);
    expect(request).toHaveBeenCalledTimes(1);
    expect(observer.getCurrentResult().isLoadingError).toBe(true);
    close();
  });
});

describe('report detail', () => {
  it('is kept per report', async () => {
    const detail = (n: number) => ({ ...report(n), events: [] });
    request.mockResolvedValueOnce(detail(1)).mockResolvedValueOnce(detail(2));
    await client.fetchQuery(reportDetailOptions(ticket(1), getAccessToken));
    await client.fetchQuery(reportDetailOptions(ticket(2), getAccessToken));
    await expect(client.fetchQuery(reportDetailOptions(ticket(1), getAccessToken))).resolves.toEqual(detail(1));
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('is loaded again after the reports were marked as outdated', async () => {
    request.mockResolvedValue({ ...report(1), events: [] });
    await client.fetchQuery(reportDetailOptions(ticket(1), getAccessToken));
    await client.invalidateQueries({ queryKey: reportKeys.all });
    await client.fetchQuery(reportDetailOptions(ticket(1), getAccessToken));
    expect(request).toHaveBeenCalledTimes(2);
  });
});
