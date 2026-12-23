import {
  infiniteQueryOptions,
  mutationOptions,
  queryOptions,
  skipToken,
} from "@tanstack/react-query";
import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import { mergeByKey } from "@/shared/utils/list";
import { getCustomerReport, listCustomerReports } from "./api";
import type { GetReportAccessToken, ReportPage, ReportSummary } from "./api";
import {
  deleteSavedTicket,
  listSavedTickets,
  saveTicket,
} from "./ticketHistoryApi";

const PAGE_SIZE = 20;
/** Reports are shown without a new request for this long. */
const STALE_MS = 60_000;

/** `reportKeys.all` covers the list and every detail, for example to mark them all as outdated. */
export const reportKeys = { all: ["reports"] as const };
/** Separate from `reportKeys`: these belong to the device, not to the signed-in customer. */
export const ticketHistoryKeys = { all: ["ticketHistory"] as const };

/** One list of all loaded pages. A report that moved to another page meanwhile appears once. */
function mergePages({ pages }: InfiniteData<ReportPage>): ReportSummary[] {
  return pages.reduce<ReportSummary[]>(
    (all, page) => mergeByKey(all, page.items, (report) => report.ticketNumber),
    [],
  );
}

/** Riwayat laporan of the signed-in customer, page by page. */
export const reportListOptions = (getAccessToken: GetReportAccessToken) =>
  infiniteQueryOptions({
    queryKey: [...reportKeys.all, "list"],
    queryFn: ({ pageParam, signal }) =>
      listCustomerReports(pageParam, PAGE_SIZE, getAccessToken, signal),
    initialPageParam: 1,
    getNextPageParam: ({ items, page, pageSize, total }: ReportPage) =>
      items.length > 0 && page * pageSize < total ? page + 1 : undefined,
    select: mergePages,
    staleTime: STALE_MS,
  });

/** One report of the signed-in customer. Loads nothing while no report is open (`null`). */
export const reportDetailOptions = (
  ticketNumber: string | null,
  getAccessToken: GetReportAccessToken,
) =>
  queryOptions({
    queryKey: [...reportKeys.all, "detail", ticketNumber],
    queryFn:
      ticketNumber === null
        ? skipToken
        : ({ signal }) =>
            getCustomerReport(ticketNumber, getAccessToken, signal),
    staleTime: STALE_MS,
  });

/** Report numbers this device got from a call or checked before, for the "Cek laporan" form. */
export const ticketHistoryOptions = () =>
  queryOptions({
    queryKey: ticketHistoryKeys.all,
    queryFn: listSavedTickets,
    staleTime: STALE_MS,
  });

/** Returned from `onSuccess`, so an action is pending until the new list is there. */
const refreshTicketHistory = (client: QueryClient) =>
  client.invalidateQueries({ queryKey: ticketHistoryKeys.all });

/** Tries again by itself: nobody sees it fail, and the number of a call arrives only once. */
export const saveTicketOptions = () =>
  mutationOptions({
    mutationFn: saveTicket,
    retry: 2,
    onSuccess: (_data, _ticket, _result, { client }) =>
      refreshTicketHistory(client),
  });

export const removeTicketOptions = () =>
  mutationOptions({
    mutationFn: deleteSavedTicket,
    onSuccess: (_data, _ticketNumber, _result, { client }) =>
      refreshTicketHistory(client),
  });
