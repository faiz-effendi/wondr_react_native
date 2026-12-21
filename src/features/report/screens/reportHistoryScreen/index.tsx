import { useCallback, useState } from "react";
import {
  FlatList,
  ScrollView,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  ScreenHeader,
} from "@/shared/components";
import useScreenStyles from "@/shared/hooks/useScreenStyles";
import useAbortableRequest from "@/shared/hooks/useAbortableRequest";
import useAndroidBack from "@/shared/hooks/useAndroidBack";
import useLatestRef from "@/shared/hooks/useLatestRef";
import usePaginatedList from "@/shared/hooks/usePaginatedList";
import { globalStyles } from "@/shared/theme/globalStyles";
import {
  getApiErrorMessage,
  isApiError,
  isUnauthorized,
} from "@/lib/http/apiErrors";
import { getCustomerReport, listCustomerReports } from "../../api";
import type {
  GetReportAccessToken,
  ReportDetail,
  ReportSummary,
} from "../../api";
import ReportContents from "../../components/ReportContents";
import ReportListItem from "../../components/ReportListItem";
import { createStyles } from "./styles";

const PAGE_SIZE = 20;

type DetailState = (
  | { status: "loading" }
  | { status: "ready"; data: ReportDetail }
  | { status: "error"; error: unknown }
) & { ticketNumber: string };

interface ReportHistoryScreenProps {
  getAccessToken: GetReportAccessToken;
  onBack: () => void;
  onSessionExpired: () => void;
}

function getErrorMessage(error: unknown, detail: boolean): string {
  return getApiErrorMessage(error, {
    status: {
      ...(detail ? { 404: "Laporan tidak ditemukan." } : {}),
      403: "Akses laporan tidak tersedia.",
      429: "Terlalu banyak permintaan. Coba lagi sebentar.",
    },
    fallback: "Laporan belum bisa dimuat. Coba lagi sebentar.",
  });
}

function canRetry(error: unknown, detail: boolean): boolean {
  return !(isApiError(error, 403) || (detail && isApiError(error, 404)));
}

function ReportSeparator() {
  const { styles } = useScreenStyles(createStyles);
  return <View style={styles.separator} />;
}

export default function ReportHistoryScreen({
  getAccessToken,
  onBack,
  onSessionExpired,
}: ReportHistoryScreenProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const insets = useSafeAreaInsets();
  const [detail, setDetail] = useState<DetailState | null>(null);
  const detailRequest = useAbortableRequest();
  const {
    list,
    more,
    nextPage,
    load,
    abort: abortList,
  } = usePaginatedList<ReportSummary>({
    fetchPage: (page, signal) =>
      listCustomerReports(page, PAGE_SIZE, getAccessToken, signal),
    getKey: (report) => report.ticketNumber,
    onError: (error) => {
      if (!isUnauthorized(error)) return false;
      cancelRequests();
      onSessionExpired();
      return true;
    },
  });

  function cancelRequests() {
    abortList();
    detailRequest.abort();
  }

  async function openDetail(ticketNumber: string) {
    const signal = detailRequest.next();
    setDetail({ ticketNumber, status: "loading" });
    try {
      const data = await getCustomerReport(
        ticketNumber,
        getAccessToken,
        signal,
      );
      if (!signal.aborted)
        setDetail({ ticketNumber, status: "ready", data });
    } catch (error) {
      if (signal.aborted) return;
      if (isUnauthorized(error)) {
        cancelRequests();
        onSessionExpired();
      } else setDetail({ ticketNumber, status: "error", error });
    } finally {
      detailRequest.done(signal);
    }
  }

  const openDetailRef = useLatestRef(openDetail);
  const handleOpen = useCallback(
    (ticketNumber: string) => void openDetailRef.current(ticketNumber),
    [openDetailRef],
  );

  const showingDetail = detail !== null;
  function handleBack() {
    if (showingDetail) {
      detailRequest.abort();
      setDetail(null);
    } else {
      cancelRequests();
      onBack();
    }
  }

  useAndroidBack(handleBack);

  const data = list.status === "ready" ? list.data : null;
  const contentStyle = [
    styles.content,
    { paddingBottom: insets.bottom + 24 * unit },
  ];

  const empty =
    list.status === "loading" ? (
      <LoadingState label="Memuat laporan…" />
    ) : list.status === "error" ? (
      <ErrorState
        message={getErrorMessage(list.error, false)}
        onRetry={canRetry(list.error, false) ? () => void load(1) : undefined}
      />
    ) : (
      <EmptyState
        icon="ticket-confirmation-outline"
        title="Belum ada laporan"
        message="Laporan yang tercatat di akunmu akan muncul di sini."
      />
    );
  const footer =
    more.status === "loading" ? (
      <LoadingState label="Memuat laporan lainnya…" />
    ) : more.status === "error" && nextPage !== null ? (
      <ErrorState
        message={getErrorMessage(more.error, false)}
        onRetry={
          canRetry(more.error, false) ? () => void load(nextPage) : undefined
        }
      />
    ) : undefined;

  return (
    <View style={[globalStyles.screen, { paddingTop: insets.top + 4 * unit }]}>
      <ScreenHeader
        title={showingDetail ? "Detail laporan" : "Riwayat laporan"}
        onBack={handleBack}
        backLabel={
          showingDetail ? "Kembali ke riwayat laporan" : "Kembali ke Bantuan"
        }
      />
      <View style={styles.fill}>
        <View
          style={styles.fill}
          pointerEvents={showingDetail ? "none" : "auto"}
          accessibilityElementsHidden={showingDetail}
          importantForAccessibility={
            showingDetail ? "no-hide-descendants" : "auto"
          }
        >
          <FlatList
            data={data?.items}
            keyExtractor={(report) => report.ticketNumber}
            contentContainerStyle={contentStyle}
            ItemSeparatorComponent={ReportSeparator}
            ListEmptyComponent={empty}
            ListFooterComponent={footer}
            onEndReachedThreshold={0.3}
            onEndReached={
              nextPage !== null &&
              more.status === "idle" &&
              !showingDetail
                ? () => void load(nextPage)
                : undefined
            }
            renderItem={({ item }) => (
              <ReportListItem report={item} onOpen={handleOpen} />
            )}
          />
        </View>
        {detail && (
          <ScrollView
            style={styles.detailOverlay}
            contentContainerStyle={[contentStyle, styles.detailContent]}
          >
            {detail.status === "loading" ? (
              <LoadingState label="Memuat detail laporan…" />
            ) : detail.status === "error" ? (
              <ErrorState
                message={getErrorMessage(detail.error, true)}
                onRetry={
                  canRetry(detail.error, true)
                    ? () => void openDetail(detail.ticketNumber)
                    : undefined
                }
              />
            ) : (
              <ReportContents report={detail.data} customer />
            )}
          </ScrollView>
        )}
      </View>
    </View>
  );
}
