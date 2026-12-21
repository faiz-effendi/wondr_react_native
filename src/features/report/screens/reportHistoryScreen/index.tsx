import { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, PillButton, ScreenHeader, WondrIcon } from "@/shared/components";
import useScreenStyles from "@/shared/hooks/useScreenStyles";
import useAbortableRequest from "@/shared/hooks/useAbortableRequest";
import useAndroidBack from "@/shared/hooks/useAndroidBack";
import usePaginatedList from "@/shared/hooks/usePaginatedList";
import { colors } from "@/shared/theme/colors";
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
import ReportContents, {
  ReportCardHeader,
} from "../../components/ReportContents";
import { formatDate } from "@/shared/utils/format";
import { categoryLabels, statusLabels } from "../../reportPresentation";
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
      <LoadingReport label="Memuat laporan…" />
    ) : list.status === "error" ? (
      <ReportLoadError error={list.error} onRetry={() => void load(1)} />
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
    more.status === "loading" ? (
      <LoadingReport label="Memuat laporan lainnya…" />
    ) : more.status === "error" && nextPage !== null ? (
      <ReportLoadError
        error={more.error}
        onRetry={() => void load(nextPage)}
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
              more.status === "idle" &&
              !showingDetail
                ? () => void load(nextPage)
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
