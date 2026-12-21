# Report reusable component, fungsi, dan hooks

21 Desember 2026

## Ringkasan

Project `wondr-training` (Expo, React Native 0.88, sekitar 7.500 baris di `src/`) sudah punya fondasi shared yang baik, yaitu `PillButton`, `ScreenHeader`, `TextField`, `BottomSheetModal`, dan `useScreenStyles`. Masalahnya, fondasi itu belum dipakai konsisten. Ditemukan **9 pola UI** yang ditulis ulang di 2 sampai 11 tempat dan **8 pola logika** (hooks dan fungsi) yang disalin antar screen.

Tiga temuan dengan dampak terbesar:

- **Kerangka layar** (safe area, header, scroll, footer) diketik ulang di 11 screen. Satu komponen `Screen` dan `ScreenFooter` akan menghapus duplikasi ini.
- **Penanganan error API** ditulis di 5 tempat dengan teks berbeda untuk kasus yang sama. Contohnya, error koneksi (status 0) punya 4 kalimat berbeda.
- **`useScreenStyles` membuat ulang StyleSheet per instance komponen.** Komponen yang dirender banyak kali, seperti `InfoRow`, `ReportCardHeader`, dan `PillButton`, masing-masing menjalankan `createStyles` sendiri. Ini satu-satunya temuan yang berdampak langsung ke performa.

Cakupan analisis: semua file di `src/shared`, `src/features/*/components`, `src/features/*/screens`, ditambah `src/lib/http`. Logika `callController` dan `mediaEngine` tidak dibahas karena bukan UI.

## Section yang bisa dijadikan komponen reusable

Ada 12 section yang sekarang ditulis langsung di dalam screen (JSX inline atau fungsi lokal) dan layak dipindah ke `src/shared/components`. Tabel diurutkan dari jumlah pemakaian terbanyak.

| Komponen usulan | Sekarang ada di | Jumlah tempat | Props usulan |
| --- | --- | --- | --- |
| `Screen` + `ScreenFooter` | Kerangka `View globalStyles.screen` + `paddingTop: insets.top + 4 * unit` + `ScreenHeader` + `ScrollView` + footer `insets.bottom + 16 * unit`, di semua screen kecuali splash dan login | 11 | `title`, `onBack`, `backLabel`, `headerRight`, `scroll`, `keyboardAvoiding`, `footer` |
| `IconTile` | Kotak ikon membulat berwarna: `ActionTile`, `ShortcutGrid`, `MenuRow`, `ReasonOption`, opsi di `supportScreen`, `TicketNumberCard`, hint `signInScreen`, hint `reportLookupScreen`, empty state `reportHistoryScreen` | 9 | `icon`, `size`, `radius`, `background`, `iconColor`, `outlined` |
| `SectionHeading` | Fungsi lokal di `homeScreen`, plus style `sectionTitle` / `heading` sendiri di `callReasonScreen`, `callScreen`, `cardSettingsScreen`, `supportScreen`, `accountDetailScreen`, `portfolioScreen` | 7 | `title`, `actionLabel`, `onAction` |
| `InlineAlert` | Pesan error di `signInScreen` (`errorMessage`), kotak `alert` di `reportLookupScreen`, teks `error` di `supportScreen`, `callWaitingScreen`, dan `callScreen` (`endedError`) | 5 | `title?`, `message`, `tone` (`danger` / `info`) |
| `Badge` | Label status di `DigitalCard` (Aktif/Diblokir), `ReportCardHeader`, `TicketNumberCard`, dan badge "Primary" di `homeScreen` serta `accountDetailScreen` | 5 | `label`, `tone`, `size` (`default` / `compact`) |
| `LoadingState`, `ErrorState`, `EmptyState` | `LoadingReport`, `ReportLoadError`, dan kartu "Belum ada laporan" yang lokal di `reportHistoryScreen` | 3 (siap dipakai fitur list lain) | Loading: `label`. Error: `message`, `onRetry?`. Empty: `icon`, `title`, `message` |
| `HintCard` | Kartu ikon + teks di `signInScreen` (aktifkan biometrik) dan `reportLookupScreen` (pakai nomor laporan). Style `hint`, `iconTile`, `hintText` identik di kedua file | 2 | `icon`, `text` |
| `ResultView` | Ilustrasi + judul + deskripsi di `callWaitingScreen` (gagal/sibuk) dan `callScreen` (panggilan selesai/terputus) | 2 | `illustration`, `title`, `body`, `children` |
| `SheetMessage` | Ikon status + judul + teks + tombol di `renderSheet()` `cardSettingsScreen`, diulang untuk langkah verify dan success | 2 | `icon`, `tone`, `title`, `message`, `actions` |
| `AccountCard` | Kartu rekening di carousel `homeScreen` dan kartu saldo `accountDetailScreen` (nama, nomor, badge Primary, saldo, dekorasi) | 2 | `account`, `variant` (`compact` / `full`), `onPress?` |
| `StepProgress` dan `Timeline` | Dua blok di `ReportContents` ("Progres penanganan" dan "Riwayat pembaruan"). Bentuknya generik, tidak khusus laporan | 1 (generik) | Steps: `steps[]`, `current`, `completed`. Timeline: `items[]` (`time`, `title`, `body`) |
| `IconLabelButton` dan `SegmentedControl` | Tombol Notifications/Receipt/Help dan tab Insights/Transactions/Growth di `DashboardHeader` (`homeScreen`) | 1 (3 tombol + 1 segmen) | Button: `icon`, `label`, `badge?`, `onPress`. Segmen: `options[]`, `value`, `onChange` |

Catatan untuk `homeScreen` dan `loginScreen`: fungsi lokal seperti `DashboardHeader`, `AccountSection`, `PromoSection`, `TopUps`, dan `Promo` menerima `styles` dan `unit` lewat props. Setelah dipindah ke file sendiri, tiap komponen sebaiknya memanggil `useScreenStyles` sendiri seperti `LoadingReport`. Dengan begitu props-nya bersih dan komponennya bisa dipakai di luar screen asalnya. Di `homeScreen` juga ada `interface UnitStylesProps` yang dideklarasikan dua kali.

## Komponen yang berulang atau tumpang tindih

Ada 10 kelompok kode yang fungsinya sama tetapi ditulis lebih dari sekali. Di beberapa kasus, komponen shared sudah ada tetapi tidak dipakai. Akibatnya perubahan desain harus diterapkan di banyak file, dan tampilannya mulai tidak seragam (ukuran font, opacity saat ditekan, teks error).

| Kelompok | File yang tumpang tindih | Masalah | Usulan |
| --- | --- | --- | --- |
| Dialog konfirmasi | `shared/components/ConfirmDialog.tsx`, `features/call/components/ConsentDialog.tsx` | Scrim, kartu, judul, isi, dan dua tombol identik. Komentar di `ConfirmDialog` bahkan menyebut "same card as the recording-consent dialog". Bedanya hanya ukuran font isi (16 vs 12) dan padding | `ConsentDialog` jadi pembungkus tipis `ConfirmDialog` dengan prop `messageSize="small"` |
| Tombol sheet | `SheetButton` lokal di `cardSettingsScreen`, `shared/components/PillButton.tsx` | `SheetButton` punya varian `primary` / `secondary` / `danger` yang sama persis dengan `PillButton`, tetapi dengan style sendiri | Hapus `SheetButton` dan pakai `PillButton` (sudah mendukung `disabled`) |
| Baris menu dengan ikon | `features/card/components/MenuRow.tsx`, 3 opsi inline di `supportScreen` (Telepon, WhatsApp, Laporan), `features/call/components/ReasonOption.tsx`, baris di `features/home/components/EntryList.tsx` | Keempatnya berpola ikon kiri + judul + deskripsi + elemen kanan. Bedanya hanya elemen kanan (chevron, radio, atau nominal) | Satu `ListRow` di shared dengan slot `leading`, `title`, `description`, `trailing`. `MenuRow` dan `ReasonOption` jadi turunan tipis |
| Baris label dan nilai | `InfoCard` / `InfoRow` di `features/call/components`, `infoRows` inline di `cardSettingsScreen`, baris info di `ReportContents` | Tiga implementasi baris "label kiri, nilai kanan". `InfoRow` sudah punya `tone` danger yang dibuat ulang manual di `cardSettingsScreen` | Pindahkan `InfoCard` / `InfoRow` ke shared dan tambahkan prop `divided` |
| Header halaman | `cardSettingsScreen` dan `supportScreen` vs `shared/components/ScreenHeader.tsx` | Dua screen membuat tombol kembali + judul sendiri, padahal 9 screen lain memakai `ScreenHeader` | `cardSettingsScreen` pakai `ScreenHeader`. Untuk `supportScreen`, tambahkan varian judul besar atau slot `children` di bawah header |
| Input teks | `TextInput` mentah di `reportLookupScreen` vs `shared/components/TextField.tsx` | Komentar `TextField` menyebut "same look as Cek laporan", tetapi layar Cek laporan justru tidak memakainya karena `TextField` belum punya state error dan teks bantuan | Tambahkan prop `error` dan `helperText` ke `TextField`, lalu pakai di `reportLookupScreen` |
| Banner promo | `Promo` lokal di `loginScreen` vs `features/home/components/PromoCard.tsx` | Struktur sama (artwork, `PartnerMarks`, pil tanggal, judul, teks legal). Kalimat legal BNI disalin kata per kata di kedua file | Minimal jadikan teks legal sebuah konstanta. Idealnya, banner login memakai `PromoCard` dengan data promo login |
| Tile shortcut | Keluhan populer di `supportScreen` vs `shared/components/ShortcutGrid.tsx` | Tile ikon berwarna + label yang sama, hanya beda ukuran dan tata letak (baris horizontal vs grid) | Pecah jadi `ShortcutTile` yang dipakai oleh `ShortcutGrid` dan oleh baris horizontal di `supportScreen` |
| Style yang disalin | `footer` di 5 file `styles.ts` (callReason, callScreen, callWaiting, promoDetail, signIn); `hint` / `iconTile` / `hintText` identik di `signInScreen` dan `reportLookupScreen`; `divider` di `cardSettingsScreen` dan `supportScreen` | Nilai sama (padding 24, paddingTop 12, latar putih) dengan `gap` yang berbeda-beda tanpa alasan desain yang jelas | Hilang dengan sendirinya setelah `ScreenFooter`, `HintCard`, dan `ListRow` dibuat |
| Umpan balik saat ditekan | `Button` (opacity 0.65 + scale) vs `Pressable` mentah di `ActionTile` (0.7), `ReasonOption` (0.75), `PillButton` (0.75), `TicketNumberCard` (0.75), `ScreenHeader` (0.6) | 5 nilai opacity berbeda untuk perilaku yang sama | Satu token `pressedStyle` di theme, atau semua memakai `Button` |

**Warna hard-coded.** `#C6C6C6` di `CarouselDots`, `#C8C8C8` di `ShortcutGrid`, dan `rgba(17,17,17,0.5)` di `BottomSheetModal` sebaiknya masuk `colors`. Dialog lain sudah memakai `colors.scrim` untuk scrim yang sama.

**Inefisiensi render di `reportHistoryScreen`:**

- `ItemSeparatorComponent={() => <View … />}` membuat tipe komponen baru di setiap render, sehingga semua separator di-unmount lalu di-mount ulang. Definisikan komponen separator di luar fungsi screen.
- `renderItem` berisi kartu laporan inline sepanjang ±20 baris. Jadikan `ReportListItem` dengan `React.memo`, supaya item lama tidak ikut render ulang saat halaman berikutnya dimuat.

## Hooks dan fungsi yang sebaiknya dibuat reusable

Logika yang paling sering disalin adalah tombol back Android, aksi async dengan status sibuk, dan pemetaan error API. Ketiganya muncul di 4 sampai 6 tempat dengan variasi kecil yang mudah membuat bug.

### Hooks

| Hook usulan | Sekarang ditulis manual di | Jumlah tempat | Yang dikerjakan |
| --- | --- | --- | --- |
| `useAndroidBack(handler, enabled?)` | `signInScreen`, `homeScreen`, `reportHistoryScreen`, `reportLookupScreen`, `AppNavigator` | 5 | Cek `Platform.OS`, pasang `BackHandler`, `return true`, lalu lepas listener saat cleanup. Simpan handler di ref supaya listener tidak dipasang ulang tiap `handleBack` berubah |
| `useAsyncAction()` | `run()` di `signInScreen`, `search()` di `reportLookupScreen`, `handleCardService()` dan `openWhatsApp()` di `supportScreen` | 4 | Ref `busy` untuk menolak tap ganda, state `pending`, reset `error`, dan `try/finally`. Mengembalikan `{ run, pending, error, setError }` |
| `useTimeout()` | Reset 2 detik di `TicketNumberCard`, jeda rate limit di `reportLookupScreen`, simulasi proses di `cardSettingsScreen`, autofocus 350 ms di `PinInput` | 4 | `set(fn, ms)` dan `clear()`, dengan `clearTimeout` otomatis saat unmount. `useCooldown(seconds)` untuk rate limit bisa dibangun di atasnya |
| `useAbortableRequest()` | `listRequest` dan `detailRequest` di `reportHistoryScreen`, `biometricRequest` di `supportScreen` | 3 | Buat `AbortController` baru, batalkan request sebelumnya, cek `signal.aborted`, batalkan semua saat unmount. Pola `generation` di `reportLookupScreen` juga bisa diganti dengan hook ini |
| `usePaginatedList(fetchPage)` | `loadPage`, `lastLoadedPage`, `mergeReports`, `nextPage`, dan `PaginationState` di `reportHistoryScreen` | 1 (sekitar 60 baris) | Mengembalikan `items`, `status`, `loadMore`, `retry`. Fitur list berikutnya (riwayat transaksi, notifikasi) tinggal memakai |
| `useLatestRef(value)` | `statusRef` di `cardSettingsScreen` | 1 (pola umum) | Menyimpan nilai terbaru di ref untuk dibaca dari timer atau listener tanpa memasukkannya ke dependency effect |
| `useCopyToClipboard()` | `TicketNumberCard` | 1 | State `idle` / `copied` / `failed`, reset otomatis, dan pengumuman aksesibilitas |
| `useElapsedSeconds(startAt, endAt, active)` | `callScreen` | 1 | `setInterval` tiap 1 detik plus sinkron ulang saat aplikasi kembali aktif (`AppState`) |
| `useKeyboardOverlap()` | `BottomSheetModal` | 1 | Mengukur bagian layar yang tertutup keyboard. Berguna untuk footer tombol di `signInScreen` dan `reportLookupScreen` |

### Fungsi

| Fungsi usulan | Sekarang ada di | Masalah |
| --- | --- | --- |
| `getApiErrorMessage(err, overrides?)` di `lib/http` | `signInError()` di `signInScreen`, `getErrorMessage()` di `reportHistoryScreen`, blok `catch` di `reportLookupScreen` dan `supportScreen`, `features/call/api/errorMessages.ts` | Lima pemetaan status ke pesan. Error koneksi (status 0) punya 4 kalimat berbeda: "Koneksi internet bermasalah. Periksa jaringanmu lalu coba lagi.", "Periksa koneksi internetmu lalu coba lagi.", "Periksa koneksi internet, lalu coba lagi.", dan versi lain di call |
| `isApiError(err, status)` atau `isUnauthorized(err)` | `err instanceof ApiError && err.status === 401` di `reportHistoryScreen` (2x), `supportScreen`, `callController`, `customerAuth` (2x) | Kondisi yang sama diketik 6 kali |
| `formatDate`, `formatDuration`, `formatRupiah` di `shared/utils/format.ts` | `formatDuration` lokal di `callScreen`, `formatDate` di `report/reportPresentation.ts`, `formatRupiah` di `home/data.ts` | Formatter tersebar, dan `formatRupiah` tinggal di file data mock sehingga ikut terhapus kalau mock diganti API |
| `maskedCard(lastDigits)` | Template `•••• ${lastDigits}` di `cardSettingsScreen` (6x) | Sudah ada `formatCardNumber` di `cardInfo.ts` yang bisa diperluas |
| `validatePin(pin)` | `cardSettingsScreen` | Logika validasi murni di dalam file screen. Pindahkan ke `features/card/` supaya mudah diuji |
| `noop` | `Button.tsx`, `ConsentDialog.tsx`, `supportScreen` | Didefinisikan 3 kali. Cukup satu di `shared/utils` |

### Perbaikan `useScreenStyles`

`useScreenStyles` memakai `useMemo` per instance komponen. Akibatnya setiap `InfoRow`, `PillButton`, `ReportCardHeader`, atau `ReasonOption` menjalankan `createStyles(unit)` sendiri walaupun hasilnya identik. Karena semua `createStyles` didefinisikan di level modul, hasilnya aman di-cache per fungsi dan per `unit`:

```ts
const cache = new WeakMap<Function, Map<number, unknown>>();

export default function useScreenStyles<T>(createStyles: (u: number) => T): ScreenStyles<T> {
  const { width: windowWidth, height } = useWindowDimensions();
  const width = Math.min(windowWidth, 480);
  const unit = width / 360;

  let byUnit = cache.get(createStyles);
  if (!byUnit) cache.set(createStyles, (byUnit = new Map()));
  let styles = byUnit.get(unit) as T | undefined;
  if (!styles) byUnit.set(unit, (styles = createStyles(unit)));

  return { width, height, unit, styles };
}
```

Dampaknya kecil per komponen, tetapi terasa di list panjang dan layar dengan banyak baris. API hook tidak berubah, jadi tidak ada file lain yang perlu diedit.

## Urutan pengerjaan refactor

Kerjakan dari yang paling murah dan paling sedikit menyentuh UI, supaya tiap langkah bisa di-review dan dicek di emulator secara terpisah. Langkah 1 dan 2 tidak mengubah tampilan sama sekali.

1. **Utilitas dan hooks tanpa UI.** Cache di `useScreenStyles`, `getApiErrorMessage` + `isApiError`, `shared/utils/format.ts`, `useAndroidBack`, `useTimeout`. Sekalian samakan teks error koneksi menjadi satu kalimat.
2. **Hooks async.** `useAsyncAction` dan `useAbortableRequest`, lalu terapkan di `signInScreen`, `supportScreen`, `reportLookupScreen`, dan `reportHistoryScreen`. Setelah itu baru ekstrak `usePaginatedList`.
3. **Hapus duplikat yang sudah punya pengganti.** `SheetButton` diganti `PillButton`, `ConsentDialog` dijadikan pembungkus `ConfirmDialog`, header manual di `cardSettingsScreen` diganti `ScreenHeader`, dan teks legal BNI dijadikan konstanta.
4. **Komponen kecil baru.** `IconTile`, `Badge`, `SectionHeading`, `InlineAlert`, `HintCard`, plus `error` dan `helperText` di `TextField`. Komponen-komponen ini dipakai oleh langkah 5.
5. **Komponen komposit.** `Screen` + `ScreenFooter`, `ListRow`, `InfoCard` / `InfoRow` di shared, `ShortcutTile`, serta `LoadingState` / `ErrorState` / `EmptyState`.
6. **Pecah screen besar.** `homeScreen` (271 baris), `reportHistoryScreen` (355 baris), dan `cardSettingsScreen` (250 baris) dipecah ke komponen di folder `components/` masing-masing fitur.

Project belum punya test. Sebelum langkah 2, sebaiknya tambahkan unit test untuk `getApiErrorMessage`, `validatePin`, `mergeReports`, dan formatter. Fungsi-fungsi ini murni dan paling berisiko berubah perilaku saat dipindah.
