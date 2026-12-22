import { infiniteQueryOptions, queryOptions, skipToken } from '@tanstack/react-query';
import type { InfiniteData } from '@tanstack/react-query';
import { mergeByKey } from '@/shared/utils/list';
import { getCustomerReport, listCustomerReports } from './api';
import type { GetReportAccessToken, ReportPage, ReportSummary } from './api';

const PAGE_SIZE = 20;
/** Reports are shown without a new request for this long. */
const STALE_MS = 60_000;

/** `reportKeys.all` covers the list and every detail, for example to mark them all as outdated. */
export const reportKeys = { all: ['reports'] as const };

/** One list of all loaded pages. A report that moved to another page meanwhile appears once. */
function mergePages({ pages }: InfiniteData<ReportPage>): ReportSummary[] {
  return pages.reduce<ReportSummary[]>((all, page) => mergeByKey(all, page.items, report => report.ticketNumber), []);
}

/** Riwayat laporan of the signed-in customer, page by page. */
export const reportListOptions = (getAccessToken: GetReportAccessToken) =>
  infiniteQueryOptions({
    queryKey: [...reportKeys.all, 'list'],
    queryFn: ({ pageParam, signal }) => listCustomerReports(pageParam, PAGE_SIZE, getAccessToken, signal),
    initialPageParam: 1,
    getNextPageParam: ({ items, page, pageSize, total }: ReportPage) =>
      items.length > 0 && page * pageSize < total ? page + 1 : undefined,
    select: mergePages,
    staleTime: STALE_MS,
  });

/** One report of the signed-in customer. Loads nothing while no report is open (`null`). */
export const reportDetailOptions = (ticketNumber: string | null, getAccessToken: GetReportAccessToken) =>
  queryOptions({
    queryKey: [...reportKeys.all, 'detail', ticketNumber],
    queryFn: ticketNumber === null
      ? skipToken
      : ({ signal }) => getCustomerReport(ticketNumber, getAccessToken, signal),
    staleTime: STALE_MS,
  });
