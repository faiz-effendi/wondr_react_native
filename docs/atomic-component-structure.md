# Rekomendasi struktur atomic component untuk `src/shared/components`

21 Desember 2026

## Ringkasan

`src/shared/components` dibagi menjadi empat folder: `atoms`, `molecules`, `organisms`, dan `templates`. Level kelima atomic design, yaitu pages, sudah ada dalam bentuk `src/features/*/screens` dan tidak perlu dipindah.

Keputusan utama:

1. **Tambahkan level `atoms`**, selain `molecules`, `organisms`, dan `templates`. Tanpa level ini, komponen paling dasar seperti `Button`, `WondrIcon`, dan `Badge` tidak punya tempat yang jelas. Komponen di level ini juga yang paling sering dipakai.
2. **Hanya UI generik yang masuk `shared`.** Komponen yang memakai tipe domain (laporan, kartu, promo, panggilan) tetap di `features/*/components`, tetapi dibangun dari atom dan molekul shared.
3. **Import hanya boleh ke level yang sama atau lebih rendah.** Atom tidak boleh mengimpor molekul, dan `shared` tidak boleh mengimpor dari `features`.
4. **Migrasi bertahap.** Langkah pertama hanya memindahkan 15 file yang sudah ada, tanpa mengubah perilaku. Komponen baru dari [refactor-report.md](refactor-report.md) ditambahkan setelahnya.

## Konsep atomic design

Atomic design diperkenalkan Brad Frost pada 2013. Konsepnya adalah *"a methodology composed of five distinct stages"* ([Atomic Design, bab 2](https://atomicdesign.bradfrost.com/chapter-2/)):

| Level | Definisi dari Frost | Arti di project ini |
| --- | --- | --- |
| Atoms | Elemen yang *"can't be broken down any further without ceasing to be functional"*, misalnya label, input, dan tombol | Primitive yang dibungkus dengan design token: tombol, ikon, teks, badge, permukaan kartu |
| Molecules | *"Relatively simple groups of UI elements functioning together as a unit"*. Molekul sebaiknya *"do one thing and do it well"* | Gabungan kecil atom dengan satu tugas: field berlabel, baris list, baris info, pesan error |
| Organisms | *"Relatively complex UI components composed of groups of molecules and/or atoms and/or other organisms"*, misalnya header | Satu bagian layar yang utuh: header halaman, dialog, bottom sheet, grid shortcut, carousel |
| Templates | *"Page-level objects that place components into a layout"*. Template fokus pada *"underlying content structure rather than the page's final content"* | Kerangka layar dengan slot: safe area, header, area scroll, footer tombol. Tidak memegang data |
| Pages | *"Specific instances of templates"* dengan konten nyata | `src/features/*/screens`. Di sinilah data, state, dan navigasi berada |

Dua catatan dari sumber yang perlu dipegang tim:

- **Ini mental model, bukan aturan kaku.** Frost menulis bahwa atomic design *"is not a linear process, but rather a mental model"* dan *"not rigid dogma"* ([bab 2](https://atomicdesign.bradfrost.com/chapter-2/)). Jadi kalau ada komponen yang bisa masuk dua level, ambil keputusan dengan aturan di bagian berikutnya, jangan diperdebatkan lama.
- **Penamaan label bisa disesuaikan.** Frost sendiri mengganti istilah kimia dengan istilah yang lebih mudah dipahami di level template ([Qt: why the labels don't matter](https://www.qt.io/blog/atomic-design-systems-why-the-labels-dont-matter?hsLang=en)).

Untuk React Native, pola yang umum adalah memakai level atoms sampai templates hanya untuk library UI shared, sementara sisanya tetap diatur per fitur ([LogRocket](https://blog.logrocket.com/atomic-design-react-native), [DEV: Atomic design in React and React Native](https://dev.to/serifcolakel/atomic-design-in-react-and-react-native-building-scalable-ui-systems-30o4)). Pola ini cocok dengan project ini, yang sudah memakai `src/features/<fitur>/`.

## Struktur folder yang direkomendasikan

```text
src/
├── shared/
│   ├── theme/              # design token: colors, fonts, images (+ spacing, radius, typography baru)
│   ├── hooks/              # useScreenStyles, useAndroidBack, useAsyncAction, ...
│   ├── utils/              # format.ts, noop, ...
│   └── components/
│       ├── atoms/
│       ├── molecules/
│       ├── organisms/
│       ├── templates/
│       └── index.ts        # re-export semua level
└── features/
    └── <fitur>/
        ├── components/     # komponen domain, dibangun dari shared
        └── screens/        # = pages
```

Satu komponen tetap satu file (`atoms/Badge.tsx`) dengan `createStyles` di dalamnya, sama seperti konvensi sekarang. Pecah ke folder `Badge/index.tsx` + `styles.ts` hanya kalau file style-nya sudah panjang, seperti yang dilakukan screen.

Setiap level punya `index.ts` yang me-re-export komponennya:

```ts
// src/shared/components/atoms/index.ts
export { default as Button } from './Button';
export { default as PillButton } from './PillButton';
export { default as WondrIcon } from './WondrIcon';
```

Dengan begitu screen cukup menulis `import { PillButton, ScreenHeader } from '@/shared/components';`. Di dalam `shared/components`, import antar komponen tetap pakai path relatif ke file langsung (`../atoms/Button`), bukan lewat barrel, supaya tidak terjadi import melingkar.

## Pemetaan komponen

### Komponen yang sudah ada (15 file)

| Komponen | Level | Alasan |
| --- | --- | --- |
| `Button` | atoms | Pembungkus `Pressable` dengan efek tekan. Primitive paling dasar |
| `PillButton` | atoms | Tombol dengan varian. Frost menggolongkan tombol sebagai atom |
| `WondrIcon` | atoms | Ikon tunggal |
| `Brand` | atoms | Satu gambar logo |
| `PartnerMarks` | atoms | Logo mitra yang selalu tampil sebagai satu unit |
| `CarouselDots` | atoms | Indikator tunggal tanpa bagian yang berdiri sendiri |
| `TextField` | molecules | Label + input |
| `PinInput` | molecules | Kotak PIN + input tersembunyi + pesan error |
| `ActionTile` | molecules | Kotak ikon + label |
| `StatusCard` | molecules | Label + nilai + badge ikon |
| `ScreenHeader` | organisms | Satu bagian layar yang utuh (tombol kembali + judul + aksi kanan) |
| `ConfirmDialog` | organisms | Dialog utuh: scrim + kartu + teks + dua tombol |
| `BottomSheetModal` | organisms | Wadah overlay dengan animasi dan penanganan keyboard |
| `ShortcutGrid` | organisms | Grid berisi banyak tile shortcut |
| `HorizontalCarousel` | organisms | Wadah scroll horizontal + indikator |

### Komponen baru dari report refactor

| Komponen | Level | Catatan |
| --- | --- | --- |
| `AppText` | atoms | Teks dengan varian `heading`, `title`, `body`, `caption`. Menggantikan pasangan `fontFamily` + `fontSize` + `lineHeight` + `color` yang diulang di hampir semua file `styles.ts` |
| `IconTile` | atoms | Kotak ikon membulat berwarna (9 tempat) |
| `Badge` | atoms | Label status (5 tempat) |
| `Card` | atoms | Permukaan putih bergaris tepi dengan radius 16. Dipakai `InfoCard`, `EntryList`, kartu laporan, dan `ReasonOption` |
| `Divider` | atoms | Garis pemisah (`cardSettingsScreen`, `supportScreen`) |
| `ListRow` | molecules | Slot `leading`, `title`, `description`, `trailing` |
| `InfoRow` | molecules | Pindahan dari `features/call/components/InfoCard.tsx`. `InfoCard` cukup diganti `Card` |
| `SectionHeading` | molecules | Judul section + link aksi opsional |
| `InlineAlert` | molecules | Pesan error atau info |
| `HintCard` | molecules | `IconTile` + teks |
| `ShortcutTile` | molecules | Satu tile shortcut. Dipakai `ShortcutGrid` dan baris keluhan populer di `supportScreen` |
| `SearchField` | molecules | Ikon cari + input (`supportScreen`) |
| `IconLabelButton` | molecules | Ikon + caption + titik notifikasi opsional (`DashboardHeader`) |
| `SegmentedControl` | molecules | Pilihan tab (`DashboardHeader`) |
| `LoadingState`, `ErrorState`, `EmptyState` | molecules | Masing-masing satu tugas, gabungan atom kecil |
| `StepProgress` | organisms | Langkah progres (dari `ReportContents`) |
| `Timeline` | organisms | Daftar kejadian berurutan (dari `ReportContents`) |
| `ResultView` | organisms | Ilustrasi + judul + deskripsi + isi tambahan |
| `SheetMessage` | organisms | Isi bottom sheet: ikon status + judul + teks + tombol aksi |
| `ScreenTemplate` | templates | Safe area + `ScreenHeader` + `ScrollView` (opsional `KeyboardAvoidingView`) + slot `footer`. Pengganti kerangka yang diulang di 11 screen |
| `ScreenFooter` | templates | Area tombol yang menempel di bawah dengan `insets.bottom`. Dipakai di dalam `ScreenTemplate`, bisa juga sendiri |
| `ListScreenTemplate` | templates | Seperti `ScreenTemplate`, tetapi isinya `FlatList` dengan slot loading, error, dan empty. Dibuat saat ada list kedua setelah `reportHistoryScreen` |

Contoh bentuk template. Perhatikan bahwa template hanya menerima slot dan opsi tata letak, bukan data domain:

```tsx
interface ScreenTemplateProps {
  title: string;
  onBack?: () => void;
  backLabel?: string;
  headerRight?: ReactNode;
  /** Bungkus isi dengan KeyboardAvoidingView (layar form). */
  keyboardAvoiding?: boolean;
  /** Tombol yang menempel di bawah layar. */
  footer?: ReactNode;
  children: ReactNode;
}
```

### Tetap di `features/*/components`

Komponen berikut terikat ke tipe atau data domain, sehingga tidak dipindah ke `shared`. Isinya cukup diubah supaya memakai atom dan molekul shared.

| Komponen | Fitur | Dibangun dari |
| --- | --- | --- |
| `DigitalCard` | card | `Badge`, `WondrIcon`, `AppText` |
| `MenuRow` | card | `ListRow` + animasi sorot |
| `PromoCard` | home | `PartnerMarks`, `AppText`. Banner login ikut memakai komponen ini |
| `EntryList` | home | `Card` + `ListRow` |
| `AccountCard` | home | `Badge`, `AppText` |
| `ReasonOption` | call | `ListRow` dengan radio di slot `trailing` |
| `TicketNumberCard` | call | `IconTile`, `Badge`, `useCopyToClipboard` |
| `CallIllustration` | call | Tetap seperti sekarang |
| `ConsentDialog` | call | Pembungkus `ConfirmDialog` dengan teks persetujuan rekaman |
| `ReportContents`, `ReportCardHeader` | report | `StepProgress`, `Timeline`, `InfoRow`, `Badge` |

## Aturan penempatan

Gunakan pertanyaan ini dari atas ke bawah. Jawaban "ya" pertama menentukan tempatnya.

1. **Apakah komponen memakai tipe domain atau data fitur** (misalnya `ReportSummary`, `Promo`, `CallReason`)? Taruh di `features/<fitur>/components`.
2. **Apakah ia mengatur tata letak satu layar penuh** (safe area, area scroll, footer) dan hanya menerima slot? Taruh di `templates`.
3. **Apakah ia membentuk satu bagian layar yang utuh** (header, dialog, sheet, grid, carousel), atau berisi beberapa molekul? Taruh di `organisms`.
4. **Apakah ia gabungan beberapa atom dengan satu tugas jelas?** Taruh di `molecules`.
5. **Selain itu**, taruh di `atoms`.

Kalau masih ragu antara dua level, pilih level yang lebih rendah. Memindahkan komponen naik satu level nanti lebih murah daripada memecah organisme yang sudah terlanjur besar.

## Aturan import

Import hanya boleh ke level yang sama atau lebih rendah.

| Dari | Boleh mengimpor |
| --- | --- |
| `atoms` | `shared/theme`, `shared/hooks`, `shared/utils`, sesama atom |
| `molecules` | Semua di atas + `atoms` |
| `organisms` | Semua di atas + `molecules` + sesama organisme |
| `templates` | Semua di atas + `organisms` |
| `features/*` | Semua isi `shared` |
| `shared/*` | Tidak boleh mengimpor dari `features` |

Dengan pemetaan di atas, import yang ada sekarang sudah sesuai aturan. Contohnya, `ScreenHeader` (organisme) mengimpor `WondrIcon` (atom), dan `PillButton` (atom) mengimpor tipe `MciGlyphName` dari `shared/types`, yang posisinya setara dengan `theme`. Aturan ini terutama untuk menjaga komponen baru.

Project ini belum memakai ESLint. Kalau nanti ditambahkan, aturan di atas bisa ditegakkan otomatis dengan [`eslint-plugin-boundaries`](https://github.com/javierbrea/eslint-plugin-boundaries) atau aturan `import/no-restricted-paths`.

## Langkah migrasi

1. **Pindahkan 15 file yang sudah ada** ke folder levelnya dengan `git mv`, tambahkan `index.ts` per level, lalu perbarui import. Perubahan ini murni mekanis. Pastikan `npm run typecheck` lolos dan aplikasi masih jalan di emulator.
2. **Tambahkan token** `spacing`, `radius`, dan `typography` di `shared/theme`, lalu buat atom `AppText`. Atom lain akan memakai token ini.
3. **Buat atom dan molekul baru** (`IconTile`, `Badge`, `Card`, `Divider`, `ListRow`, `InfoRow`, `SectionHeading`, `InlineAlert`, `HintCard`). Terapkan ke screen satu per satu.
4. **Buat `ScreenTemplate` dan `ScreenFooter`**, lalu migrasikan 11 screen. Mulai dari layar yang sederhana (`portfolioScreen`, `promoDetailScreen`) sebelum layar form (`signInScreen`, `reportLookupScreen`).
5. **Rapikan komponen fitur** supaya memakai shared, sesuai tabel di bagian sebelumnya.
6. **Opsional:** tambahkan ESLint dengan aturan boundary.

Langkah 1 sampai 3 bisa berjalan paralel dengan langkah 1 dan 2 di report refactor (utilitas, hooks, dan pemetaan error), karena tidak menyentuh file yang sama.

## Sumber

- Brad Frost, [Atomic Design, bab 2: Atomic Design Methodology](https://atomicdesign.bradfrost.com/chapter-2/)
- Brad Frost, [The Part and the Whole](https://bradfrost.com/blog/post/the-part-and-the-whole/)
- Qt, [Atomic design systems: why the labels don't matter](https://www.qt.io/blog/atomic-design-systems-why-the-labels-dont-matter?hsLang=en)
- LogRocket, [Atomic design in React Native](https://blog.logrocket.com/atomic-design-react-native) (2022)
- DEV Community, [Atomic Design in React and React Native](https://dev.to/serifcolakel/atomic-design-in-react-and-react-native-building-scalable-ui-systems-30o4)
- [refactor-report.md](refactor-report.md), untuk daftar komponen, hooks, dan duplikasi di project ini
