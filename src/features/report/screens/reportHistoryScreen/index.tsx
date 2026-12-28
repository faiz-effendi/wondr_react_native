import { useEffect, useState } from "react";
import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  EmptyState,
  ErrorState,
  InlineAlert,
  LoadingState,
  PullToRefreshList,
  ScreenTemplate,
} from "@/shared/components";
import useScreenStyles from "@/shared/hooks/useScreenStyles";
import useAndroidBack from "@/shared/hooks/useAndroidBack";
import { isUnauthorized } from "@/lib/http/apiErrors";
import type { GetReportAccessToken } from "../../api";
import ReportDetailOverlay from "../../components/ReportDetailOverlay";
import ReportListItem from "../../components/ReportListItem";
import ReportListSkeleton from "../../components/ReportListSkeleton";
import { canRetry, getErrorMessage } from "../../reportErrors";
import {
  reportDetailOptions,
  reportKeys,
  reportListOptions,
} from "../../reportQueries";
import { createStyles } from "./styles";

/** How long a failed update of the list is reported. */
const NOTICE_MS = 5_000;

interface ReportHistoryScreenProps {
  getAccessToken: GetReportAccessToken;
  /** Opens this report at once. Back then goes to the list. */
  initialTicketNumber?: string;
  onBack: () => void;
  onSessionExpired: () => void;
}

function ReportSeparator() {
  const { styles } = useScreenStyles(createStyles);
  return <View style={styles.separator} />;
}

export default function ReportHistoryScreen({
  getAccessToken,
  initialTicketNumber,
  onBack,
  onSessionExpired,
}: ReportHistoryScreenProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [openTicket, setOpenTicket] = useState<string | null>(
    initialTicketNumber ?? null,
  );
  const list = useInfiniteQuery(reportListOptions(getAccessToken));
  const detail = useQuery(reportDetailOptions(openTicket, getAccessToken));

  const sessionExpired =
    isUnauthorized(list.error) || isUnauthorized(detail.error);
  useEffect(() => {
    if (sessionExpired) onSessionExpired();
  }, [sessionExpired, onSessionExpired]);

  // The time of the last error that is no longer reported. An error from before this visit isn't either.
  const [hiddenErrorAt, setHiddenErrorAt] = useState(list.errorUpdatedAt);
  useEffect(() => {
    const timer = setTimeout(
      () => setHiddenErrorAt(list.errorUpdatedAt),
      NOTICE_MS,
    );
    return () => clearTimeout(timer);
  }, [list.errorUpdatedAt]);

  const showingDetail = openTicket !== null;
  function handleBack() {
    // Closing the report or the screen also cancels its running request.
    if (showingDetail) setOpenTicket(null);
    else onBack();
  }

  useAndroidBack(handleBack);

  /** Loads the list again. The stored details are outdated too: they load again when opened. */
  function refreshReports() {
    return queryClient.invalidateQueries({ queryKey: reportKeys.all });
  }

  // The sign-in form is about to open: no error message for that.
  const listError = sessionExpired ? null : list.error;
  // A list the customer may no longer see is not shown from the cache either.
  const accessDenied =
    listError !== null &&
    !list.isFetchNextPageError &&
    !canRetry(listError, false);
  const reports = accessDenied ? undefined : list.data;
  const contentStyle = [
    styles.content,
    { paddingBottom: insets.bottom + 24 * unit },
  ];

  const empty = reports ? (
    <EmptyState
      icon="ticket-confirmation-outline"
      title="Belum ada laporan"
      message="Laporan yang tercatat di akunmu akan muncul di sini."
    />
  ) : listError ? (
    <ErrorState
      message={getErrorMessage(listError, false)}
      onRetry={accessDenied ? undefined : () => void list.refetch()}
    />
  ) : (
    <ReportListSkeleton />
  );
  const outdated =
    reports &&
    listError &&
    list.isRefetchError &&
    list.errorUpdatedAt !== hiddenErrorAt ? (
      <InlineAlert
        appearance="box"
        title="Laporan belum diperbarui"
        message={getErrorMessage(listError, false)}
        style={styles.notice}
      />
    ) : undefined;
  const footer = list.isFetchingNextPage ? (
    <LoadingState label="Memuat laporan lainnya…" />
  ) : listError && list.isFetchNextPageError ? (
    <ErrorState
      message={getErrorMessage(listError, false)}
      onRetry={
        canRetry(listError, false) ? () => void list.fetchNextPage() : undefined
      }
    />
  ) : undefined;
  // Not during an update of the list: loading a page would cancel it.
  const canLoadMore =
    list.hasNextPage &&
    !list.isFetching &&
    !list.isFetchNextPageError &&
    !showingDetail;

  return (
    <ScreenTemplate
      title={showingDetail ? "Detail laporan" : "Riwayat laporan"}
      onBack={handleBack}
      backLabel={
        showingDetail ? "Kembali ke riwayat laporan" : "Kembali ke Bantuan"
      }
      body="none"
    >
      <View style={styles.fill}>
        <View
          style={styles.fill}
          pointerEvents={showingDetail ? "none" : "auto"}
          accessibilityElementsHidden={showingDetail}
          importantForAccessibility={
            showingDetail ? "no-hide-descendants" : "auto"
          }
        >
          <PullToRefreshList
            data={reports}
            keyExtractor={(report) => report.ticketNumber}
            contentContainerStyle={contentStyle}
            ItemSeparatorComponent={ReportSeparator}
            onRefresh={refreshReports}
            header={outdated}
            ListEmptyComponent={empty}
            ListFooterComponent={footer}
            onEndReachedThreshold={0.3}
            onEndReached={
              canLoadMore ? () => void list.fetchNextPage() : undefined
            }
            renderItem={({ item }) => (
              <ReportListItem report={item} onOpen={setOpenTicket} />
            )}
          />
        </View>
        {showingDetail && (
          <ReportDetailOverlay
            report={detail.data}
            error={sessionExpired ? null : detail.error}
            contentStyle={contentStyle}
            onRetry={() => void detail.refetch()}
          />
        )}
      </View>
    </ScreenTemplate>
  );
}
