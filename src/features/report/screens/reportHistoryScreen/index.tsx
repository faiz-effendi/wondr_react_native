import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  BackHandler,
  FlatList,
  Platform,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Button from "@/shared/components/Button";
import PillButton from "@/shared/components/PillButton";
import ScreenHeader from "@/shared/components/ScreenHeader";
import WondrIcon from "@/shared/components/WondrIcon";
import useScreenStyles from "@/shared/hooks/useScreenStyles";
import { colors } from "@/shared/theme/colors";
import { globalStyles } from "@/shared/theme/globalStyles";
import { ApiError } from "@/lib/http/httpClient";
import { getCustomerReport, listCustomerReports } from "../../api";
import type {
  GetReportAccessToken,
  ReportDetail,
  ReportPage,
  ReportSummary,
} from "../../api";
import ReportContents, {
  ReportCardHeader,
} from "../../components/ReportContents";
import {
  categoryLabels,
  formatDate,
  statusLabels,
} from "../../reportPresentation";
import { createStyles } from "./styles";

const PAGE_SIZE = 20;

type LoadState<T> =
  | { status: "loading" }
  | { status: "ready"; data: T }
  | { status: "error"; error: unknown };
type DetailState = LoadState<ReportDetail> & { ticketNumber: string };
type PaginationState =
  | { status: "idle" | "loading" }
  | { status: "error"; error: unknown };

interface ReportHistoryScreenProps {
  getAccessToken: GetReportAccessToken;
  onBack: () => void;
  onSessionExpired: () => void;
}

function getErrorMessage(error: unknown, detail: boolean): string {
  if (error instanceof ApiError) {
    if (detail && error.status === 404) return "Laporan tidak ditemukan.";
    if (error.status === 403) return "Akses laporan tidak tersedia.";
    if (error.status === 0) return "Periksa koneksi internetmu lalu coba lagi.";
    if (error.status === 429)
      return "Terlalu banyak permintaan. Coba lagi sebentar.";
  }
  return "Laporan belum bisa dimuat. Coba lagi sebentar.";
}

function canRetry(error: unknown, detail: boolean): boolean {
  return !(
    error instanceof ApiError &&
    (error.status === 403 || (detail && error.status === 404))
  );
}

function mergeReports(
  previous: ReportSummary[],
  incoming: ReportSummary[],
): ReportSummary[] {
  const reports = new Map(
    previous.map((report) => [report.ticketNumber, report]),
  );
  for (const report of incoming) reports.set(report.ticketNumber, report);
  return [...reports.values()];
}

function LoadingReport({ label }: { label: string }) {
  const { styles } = useScreenStyles(createStyles);
  return (
    <View style={styles.feedback} accessibilityLiveRegion="polite">
      <ActivityIndicator color={colors.tealIcon} />
      <Text style={styles.message}>{label}</Text>
    </View>
  );
}

function ReportLoadError({
  error,
  detail = false,
  onRetry,
}: {
  error: unknown;
  detail?: boolean;
  onRetry: () => void;
}) {
  const { styles } = useScreenStyles(createStyles);
  return (
    <View style={styles.feedback}>
      <Text accessibilityRole="alert" style={styles.message}>
        {getErrorMessage(error, detail)}
      </Text>
      {canRetry(error, detail) && (
        <PillButton label="Coba lagi" variant="secondary" onPress={onRetry} />
      )}
    </View>
  );
}

export default function ReportHistoryScreen({
  getAccessToken,
  onBack,
  onSessionExpired,
}: ReportHistoryScreenProps) {
  const { unit, styles } = useScreenStyles(createStyles);
  const insets = useSafeAreaInsets();
  const [list, setList] = useState<LoadState<ReportPage>>({
    status: "loading",
  });
  const [pagination, setPagination] = useState<PaginationState>({
    status: "idle",
  });
  const [detail, setDetail] = useState<DetailState | null>(null);
  const listRequest = useRef<AbortController | null>(null);
  const detailRequest = useRef<AbortController | null>(null);
  const lastLoadedPage = useRef(0);

  const cancelRequests = useCallback(() => {
    listRequest.current?.abort();
    listRequest.current = null;
    detailRequest.current?.abort();
    detailRequest.current = null;
  }, []);

  const loadPage = useCallback(
    async (page: number) => {
      if (listRequest.current || page <= lastLoadedPage.current) return;
      const request = new AbortController();
      listRequest.current = request;
      if (page === 1) setList({ status: "loading" });
      else setPagination({ status: "loading" });

      try {
        const data = await listCustomerReports(
          page,
          PAGE_SIZE,
          getAccessToken,
          request.signal,
        );
        if (request.signal.aborted) return;
        lastLoadedPage.current = data.page;
        setList((previous) => ({
          status: "ready",
          data: {
            ...data,
            items: mergeReports(
              previous.status === "ready" ? previous.data.items : [],
              data.items,
            ),
          },
        }));
        setPagination({ status: "idle" });
      } catch (error) {
        if (request.signal.aborted) return;
        if (error instanceof ApiError && error.status === 401) {
          cancelRequests();
          onSessionExpired();
        } else if (page === 1) setList({ status: "error", error });
        else setPagination({ status: "error", error });
      } finally {
        if (listRequest.current === request) listRequest.current = null;
      }
    },
    [getAccessToken, onSessionExpired, cancelRequests],
  );

  useLayoutEffect(() => cancelRequests, [cancelRequests]);
  useEffect(() => {
    void loadPage(1);
  }, [loadPage]);

  async function openDetail(ticketNumber: string) {
    detailRequest.current?.abort();
    const request = new AbortController();
    detailRequest.current = request;
    setDetail({ ticketNumber, status: "loading" });
    try {
      const data = await getCustomerReport(
        ticketNumber,
        getAccessToken,
        request.signal,
      );
      if (!request.signal.aborted)
        setDetail({ ticketNumber, status: "ready", data });
    } catch (error) {
      if (request.signal.aborted) return;
      if (error instanceof ApiError && error.status === 401) {
        cancelRequests();
        onSessionExpired();
      } else setDetail({ ticketNumber, status: "error", error });
    } finally {
      if (detailRequest.current === request) detailRequest.current = null;
    }
  }

  const showingDetail = detail !== null;
  const handleBack = useCallback(() => {
    if (showingDetail) {
      detailRequest.current?.abort();
      detailRequest.current = null;
      setDetail(null);
    } else {
      cancelRequests();
      onBack();
    }
  }, [showingDetail, cancelRequests, onBack]);

  useEffect(() => {
    if (Platform.OS !== "android") return;
    const listener = BackHandler.addEventListener("hardwareBackPress", () => {
      handleBack();
      return true;
    });
    return () => listener.remove();
  }, [handleBack]);

  const data = list.status === "ready" ? list.data : null;
  const nextPage =
    data !== null &&
    data.items.length > 0 &&
    data.page * data.pageSize < data.total
      ? data.page + 1
      : null;
  const contentStyle = [
    styles.content,
    { paddingBottom: insets.bottom + 24 * unit },
  ];

  const empty =
    list.status === "loading" ? (
      <LoadingReport label="Memuat laporan…" />
    ) : list.status === "error" ? (
      <ReportLoadError error={list.error} onRetry={() => void loadPage(1)} />
    ) : (
      <View style={[styles.card, styles.emptyCard]}>
        <View style={styles.iconTile}>
          <WondrIcon name="ticket-confirmation-outline" size={24 * unit} />
        </View>
        <Text accessibilityRole="header" style={styles.emptyTitle}>
          Belum ada laporan
        </Text>
        <Text style={styles.message}>
          Laporan yang tercatat di akunmu akan muncul di sini.
        </Text>
      </View>
    );
  const footer =
    pagination.status === "loading" ? (
      <LoadingReport label="Memuat laporan lainnya…" />
    ) : pagination.status === "error" && nextPage !== null ? (
      <ReportLoadError
        error={pagination.error}
        onRetry={() => void loadPage(nextPage)}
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
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            ListEmptyComponent={empty}
            ListFooterComponent={footer}
            onEndReachedThreshold={0.3}
            onEndReached={
              nextPage !== null &&
              pagination.status === "idle" &&
              !showingDetail
                ? () => void loadPage(nextPage)
                : undefined
            }
            renderItem={({ item }) => (
              <Button
                label={`${item.subject}, ${item.ticketNumber}, ${statusLabels[item.status]}`}
                onPress={() => void openDetail(item.ticketNumber)}
                style={styles.card}
              >
                <ReportCardHeader report={item} customer compact />
                <View style={styles.cardBody}>
                  <View style={styles.cardCopy}>
                    <Text style={styles.subject}>{item.subject}</Text>
                    <Text style={styles.category}>
                      {categoryLabels[item.category]}
                    </Text>
                  </View>
                  <WondrIcon name="chevron-right" size={24 * unit} />
                </View>
                <Text style={styles.updated}>
                  Diperbarui {formatDate(item.updatedAt)}
                </Text>
              </Button>
            )}
          />
        </View>
        {detail && (
          <ScrollView
            style={styles.detailOverlay}
            contentContainerStyle={[contentStyle, styles.detailContent]}
          >
            {detail.status === "loading" ? (
              <LoadingReport label="Memuat detail laporan…" />
            ) : detail.status === "error" ? (
              <ReportLoadError
                detail
                error={detail.error}
                onRetry={() => void openDetail(detail.ticketNumber)}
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
