# wondr by BNI Demo

Prototipe React Native untuk pembelajaran internal. Beranda menampilkan data perbankan contoh. Login akun training terhubung ke Wondr Core Simulator, sedangkan telepon CS dan pengecekan laporan memakai backend wondr Care.

**Isi:** [Menjalankan proyek](#menjalankan-proyek) · [Status fitur](#status-fitur) · [Tech stack](#tech-stack) · [Alur aplikasi](#alur-aplikasi) · [Struktur proyek](#struktur-proyek) · [Penyimpanan lokal dan sesi](#penyimpanan-lokal-dan-sesi) · [Batasan yang diketahui](#batasan-yang-diketahui)

## Menjalankan proyek

Aplikasi ini memakai modul native (misalnya `react-native-webrtc`), jadi **tidak bisa dibuka di Expo Go**. Gunakan development build.

### Yang dibutuhkan

- Node.js 22.13+ (seri 22), 24.3+ (seri 24), atau 26+.
- HP Android dengan **USB debugging** aktif, terhubung lewat kabel USB.

### Pertama kali

1. Salin [.env.example](.env.example) menjadi `.env`, lalu isi config Firebase. Langkahnya ada di [Menyiapkan Firestore](#menyiapkan-firestore). Tanpa isian ini aplikasi tetap jalan, hanya nomor laporan tersimpan yang tidak muncul.
2. Sambungkan HP, lalu jalankan:

   ```sh
   npm ci
   npx expo prebuild --platform android --no-install --no-clean
   npm run android:dev
   ```

`npm ci` memasang semua dependensi persis seperti di `package-lock.json`. `npm run android:dev` mem-build APK debug, memasangnya ke HP, lalu menjalankan Metro. Expo menyiapkan USB forwarding dan membuka aplikasi dengan alamat Metro localhost.

Ulangi ketiga perintah itu setiap kali dependensi native atau `app.json` berubah. Folder `android/` dan `ios/` dibuat oleh `prebuild` dan tidak di-commit.

### Sehari-hari

Setelah APK debug terpasang, cukup jalankan Metro:

```sh
npm run start:dev
```

Setelah `git pull` atau pindah branch, jalankan `npm install` dulu kalau `package.json` berubah. Kalau yang berubah dependensi native, build ulang seperti di [Pertama kali](#pertama-kali). Contohnya `expo-notifications`: APK yang dibuat sebelum library itu ada akan error saat memuat kode terbaru.

Sambungkan HP lewat USB dan tekan **a** di terminal Metro. Saat dibuka lewat ikon, development build mencoba `http://localhost:8081` dan kembali ke Expo Dev Launcher jika Metro belum bisa dijangkau.

APK debug tidak membawa kode JavaScript di dalamnya. Kodenya selalu diambil dari Metro di laptop, jadi Metro harus tetap berjalan selama aplikasi dipakai.

### APK yang jalan tanpa laptop

APK dari EAS Build sudah membawa kode JavaScript, jadi bisa dibagikan dan dipakai tanpa Metro. Butuh akun Expo yang punya akses ke proyek ini.

```sh
npx eas-cli build --platform android --profile preview
```

Setelah selesai, buka link build di HP untuk mengunduh dan memasang APK-nya. Profil build dan config Firebase untuk EAS ada di [eas.json](eas.json), bukan di `.env`.

| Profil | Hasil |
|---|---|
| `development` | Development build, tetap butuh Metro |
| `preview` | APK untuk dites dan dibagikan |
| `production` | Build rilis, nomor versinya naik otomatis |

### Perintah lain

| Perintah | Fungsi |
|---|---|
| `npm run typecheck` | Cek tipe TypeScript. Jalankan sebelum commit |
| `npm test` | Menjalankan semua test dan menulis laporan coverage ke `coverage/`. Penjelasannya ada di [Testing](#testing) |
| `npm run build:leaflet` | Membuat ulang `leafletAssets.ts`. Jalankan setelah mengganti versi `leaflet` |
| `npx expo run:android --variant release` | Build APK release di laptop, yang jalan tanpa Metro. Masih ditandatangani dengan debug keystore |
| `npm run web` | Menjalankan target web Expo. Fitur VoIP dan login biometrik ditargetkan ke native |
| `npx expo start --dev-client --clear` | Jalankan Metro sambil membersihkan cache, misalnya setelah memindah file atau mengubah `.env` |

### Kalau ada masalah

**APK gagal dipasang ("Aplikasi tidak terpasang").** APK debug dari laptop dan APK dari EAS memakai package ID yang sama (`com.bni.wondrtraining`), tetapi tanda tangannya berbeda, sehingga Android menolak menimpanya. Hapus aplikasi training yang lama dulu, lalu pasang lagi. Menghapusnya juga menghapus pilihan biometrik dan ID perangkat, jadi daftar nomor laporan tamu yang lama tidak muncul lagi. Aplikasi wondr asli memakai package ID lain dan tidak perlu dihapus.

**"There was a problem loading the project".** Error `java.net.ConnectException: Failed to connect to /10.x.x.x` artinya HP tidak bisa menjangkau Metro di laptop. Penyebab yang umum:

- Wi-Fi laptop berprofil **Public**, sehingga Windows Firewall memblokir port 8081.
- Jaringan kantor atau kampus memakai *client isolation*, sehingga perangkat di Wi-Fi yang sama tidak bisa saling terhubung.

Sambungkan kembali kabel USB dan tekan **a** di terminal Metro untuk membuka alamat localhost dan memasang ulang forwarding.

**Gambar atau animasi tidak muncul setelah kabel USB sempat lepas.** Di APK debug, gambar juga diambil dari Metro. Pasang ulang forwarding dengan `adb reverse tcp:8081 tcp:8081`, lalu buka lagi layarnya.

### Menyiapkan Firestore

Firestore menyimpan nomor laporan tamu untuk **Cek laporan**.

1. Di Firebase console, buka **Project settings → Your apps** dan tambahkan app **Web**.
2. Salin [.env.example](.env.example) menjadi `.env`, lalu isi dari `firebaseConfig` yang ditampilkan. `.env` tidak di-commit. Jangan pernah memasukkan service account key ke aplikasi.
3. Tempel isi [firestore.rules](firestore.rules) ke **Firestore Database → Rules**, lalu **Publish**. Ulangi setiap kali file itu berubah.
4. Jalankan ulang Metro dengan `--clear` supaya `.env` terbaca. Build release di laptop membacanya saat proses build, sedangkan EAS memakai nilai di `eas.json`.

Tamu tidak login, jadi ID perangkat yang acak berfungsi sebagai kunci: siapa pun yang tahu ID itu bisa membaca dan menghapus daftarnya. Jangan menulis ID perangkat ke log, query key, atau layar.

## Status fitur

Yang sudah ada di `main`:

| Fitur | Isi | Data |
|---|---|---|
| Login | Nomor HP dan kata sandi (bisa ditampilkan dengan ikon mata), login sidik jari, **Keluar**, dan **Log out**. Pilihan biometrik diingat setelah aplikasi ditutup | Core-sim |
| Beranda | Rekening dengan saldo yang bisa disembunyikan, Portofolio, Detail rekening, dan Detail promo | Contoh |
| Telepon CS | Untuk nasabah dan tamu: tombol geser untuk menelepon, antrean, panggilan suara, sambung ulang, persetujuan rekaman, dan lokasi penelepon | wondr Care |
| Laporan | **Riwayat laporan** untuk nasabah dan **Cek laporan** untuk tamu | wondr Care |
| Notifikasi laporan | Banner saat CS membuat laporan. Diketuk, laporannya terbuka. Notifikasi lokal, bukan push | wondr Care |
| Nomor laporan tersimpan | Nomor dari telepon CS dan yang pernah dicek tamu muncul saat kolom nomor ditekan | Firestore |
| ATM & cabang terdekat | Peta, pencarian, jarak dari posisi pengguna, dan petunjuk arah | 8 cabang di dalam aplikasi |
| Pengaturan Kartu | Blokir kartu dan ganti PIN | Simulasi, tidak tersimpan |

Beberapa bagian baru berupa tampilan dan belum punya fungsi:

- **Halaman sambutan:** semua pintasan (E-Wallet, QRIS, TapCash, Mobile Tunai).
- **Beranda:** QRIS, top-up, Profile, Notifications, Receipt, tab di header, dan pintasan selain **Nearest ATM**.
- **Bantuan:** kolom pencarian.

## Tech stack

| Bagian | Yang dipakai |
|---|---|
| Mobile | Expo SDK 58, React Native 0.88.1 dengan Hermes dan New Architecture, React 19.3, TypeScript 6 mode `strict` |
| Build dan pengembangan | Node.js dan npm, Metro, Expo Dev Client, Expo Prebuild, EAS Build, serta Android SDK, NDK, dan Gradle |
| UI | Komponen React Native, React Native Safe Area Context, React Native Gesture Handler untuk kartu yang ditarik di peta dan tombol geser telepon, Expo Font untuk TT Interphases, dan MaterialCommunityIcons melalui Expo Vector Icons |
| Navigasi dan state | React Navigation 7 (native stack) di `AppNavigator`, dengan `react-native-screens`. Status login dan biometrik ada di store Zustand `useAuthStore`, yang hanya ditulis oleh `CustomerAuth`. Status kartu simulasi ada di `useCardStore`. Kedua store memakai Immer, dan `useAuthStore` memakai `persist` untuk mengingat pilihan biometrik. `NavigationSession` berisi alur masuk dan keluar. `useSyncExternalStore` membaca state `CallController`. `CallProvider` membagikan state panggilan ke layar |
| HTTP | `fetch` dan `AbortController` lewat `apiRequest`, dengan timeout, bearer token, dan pemetaan error API. wondr Care memakai envelope `{ success, data }`, sedangkan core-sim mengembalikan JSON langsung |
| Cache data server | TanStack Query 5, hanya di memori. Dipakai untuk Riwayat laporan, nomor laporan tersimpan, daftar kantor cabang, dan posisi pengguna di peta, dan dikosongkan saat sesi nasabah berakhir |
| Riwayat nomor tamu | Cloud Firestore lewat `firebase/firestore/lite` (JavaScript saja, tanpa modul native). Aksesnya diatur [firestore.rules](firestore.rules) |
| Peta dan lokasi | Leaflet 1.9 di dalam `react-native-webview`, dengan gambar peta dari OpenStreetMap. Expo Location untuk posisi pengguna |
| Penyimpanan dan biometrik | Expo SecureStore untuk penyimpanan native terenkripsi, termasuk refresh token login biometrik. Expo Crypto untuk UUID perangkat. Expo Local Authentication untuk verifikasi sidik jari saat mengaktifkan dan memakai login biometrik |
| Signaling | Socket.IO lewat WebSocket. Menerima perubahan status panggilan dan antrean, event persetujuan rekaman, serta nomor laporan dari agen |
| Media dan audio | `react-native-webrtc` mengambil audio mikrofon. `mediasoup-client` mengirim dan menerima audio melalui SFU. `react-native-incall-manager` mengatur sesi audio dan perpindahan speaker |
| Clipboard | Expo Clipboard menyalin nomor laporan dari layar panggilan selesai |
| API VoIP dan laporan | wondr Care di `https://wondr-api.azzban.my.id`. Repo backend memakai Express 5 di Bun, Oracle dengan migrasi Flyway, mediasoup SFU, dan coturn |
| Autentikasi nasabah training | Wondr Core Simulator di `https://wondr-core.azzban.my.id`. Core-sim menerbitkan Customer JWT RS256, lalu wondr Care memvalidasinya lewat JWKS |

Konfigurasi origin, dependensi, dan modul native ada di [env.ts](src/lib/config/env.ts), [package.json](package.json), dan [app.json](app.json). Implementasi server ada di [repo wondr Care](https://github.com/AzzBAN/wondr-call-cs-backend).

## Alur aplikasi

### Login dan Beranda

1. **Splash** tampil sekitar 1,3 detik setelah font siap, lalu membuka halaman sambutan **Login** (banner promo, pintasan, tombol **Login**, dan tombol **Bantuan**).
2. Tombol **Login** membuka form **Masuk** di halaman sendiri. Kalau biometrik sudah diaktifkan, sidik jari langsung diminta dan **Beranda** terbuka setelah berhasil. Membatalkannya menyisakan form **Masuk**. Pada login pertama, masukkan **Nomor HP** dan **Kata sandi** akun training. Tombol **Masuk** baru aktif setelah kedua kolom terisi. Aplikasi memanggil `POST /wondr/auth/login` di core-sim. Kegagalan tampil sebagai teks merah di bawah kolom kata sandi.
3. Di perangkat yang mendukung biometrik, setelah login dengan kata sandi muncul langkah **Aktifkan biometrik** (**Nanti saja** untuk melewati; tombol kembali Android sama dengan **Nanti saja**). Setelah sidik jari dibatalkan atau gagal, form menampilkan tombol **Masuk dengan biometrik** di bawah **Masuk** untuk mencoba lagi. Setelah autentikasi OS berhasil, aplikasi memanggil `POST /wondr/auth/refresh` untuk membuka sesi baru.
4. **Beranda** menampilkan promo, top-up, dan QRIS. Shortcut **Help** di sebelah **Receipt** membuka **Bantuan**.
5. Baris **Your transaction accounts** (Portofolio dan 2 rekening) dan **Promos for you** (5 promo) bisa digeser, dan titik di bawahnya mengikuti posisi geser. **See Portfolio** membuka **Portofolio**, kartu rekening membuka **Detail rekening** (saldo, riwayat transaksi), ikon mata di kartu menampilkan atau menyembunyikan saldo rekening itu, dan kartu promo membuka **Detail promo** (periode, tentang promo, syarat & ketentuan). Tombol kembali, termasuk tombol kembali Android, mengembalikan ke Beranda di posisi yang sama. Data rekening dan promo bersifat contoh, tanpa API.

### Telepon CS

| Jalur | Cara mulai | Kembali setelah panggilan |
|---|---|---|
| Pengguna login | **Beranda → Help → Bantuan → Telepon bebas pulsa**. Aplikasi mengirim `POST /api/calls` dengan Customer JWT dan `{ callReason }`. | **Bantuan**, atau **Login** jika sesi nasabah sudah berakhir. |
| Tamu | **Login → Bantuan → Telepon bebas pulsa**. Aplikasi mengirim `POST /api/guest/session` dengan `{ deviceId }`, lalu memakai Guest JWT untuk `POST /api/calls`. | **Bantuan**. |

1. Pilih **Transaksi gagal**, **Pertanyaan umum**, **Kendala login**, **Blokir kartu**, atau **Laporan penipuan**. Pilihan ini dikirim sebagai `callReason`. Backend mendahulukan **Transaksi gagal** (`FAILED_TRANSACTION`), **Blokir kartu**, dan **Laporan penipuan** di antrean. Begitu layar ini dibuka, aplikasi meminta izin mikrofon, lokasi, lalu notifikasi (dialog notifikasi hanya ada di Android 13 ke atas). Geser lingkaran **Geser untuk telepon** sampai ujung untuk membuka kartu rekaman panggilan dan akses lokasi. Latar tombolnya abu lalu makin hijau, dan lingkaran yang dilepas sebelum 90% kembali ke awal. Mengetuk tombolnya dua kali sama dengan menggeser. **Lanjutkan** menyetujui rekaman dan memulai panggilan. **Batal** atau tombol kembali Android menutup kartu tanpa menelepon, dan lingkarannya kembali ke awal. Tanpa izin mikrofon, menggeser tombol memintanya lagi. Kalau tetap ditolak, muncul kartu dengan tombol **Izinkan**, atau **Buka Pengaturan** bila Android tidak lagi menampilkan dialognya. Panggilan baru dimulai setelah mikrofon diizinkan. Izin lokasi boleh ditolak: panggilan tetap berjalan tanpa mengirim lokasi. **Coba Lagi** memulai ulang tanpa menampilkan kartu.
2. Backend mengembalikan status panggilan, Call Token, path signaling, ICE servers, dan pengaturan reconnect. Aplikasi membuka Socket.IO dengan Call Token dan memakai `GET /api/calls/{uuid}/queue-position` saat signaling antrean putus. **Batalkan Panggilan** memakai `POST /api/calls/{uuid}/cancel`. Dengan izin lokasi, satu posisi dikirim di latar belakang lewat `POST /api/calls/{uuid}/location`. Izin yang ditolak, GPS yang mati, atau request yang gagal tidak menahan panggilan dan tidak menampilkan pesan.
3. Saat agen menjawab, status `ONGOING` membuka layar panggilan. Satu transport WebRTC mengirim audio mikrofon ke SFU dan satu menerima audio agen. Layar menyediakan timer, Speaker, dan Bisukan. Saat backend mengirim `consent_prompt`, aplikasi langsung mengirim persetujuan dari kartu sebelum antre, apa pun versi teks yang dikirim server. Dialog persetujuan hanya muncul di dalam panggilan jika tidak ada persetujuan sebelum antre (panggilan dipulihkan setelah aplikasi dibuka ulang) atau pengiriman gagal. **Catatan:** backend mencatat persetujuan dengan versi teks aktifnya (saat ini `v1.0`), bukan teks R03 di `src/features/call/consentText.ts`. Agar catatan persetujuan sama dengan teks yang dilihat nasabah, daftarkan teks R03 sebagai versi aktif di tabel `consent_text` backend.
4. Jika koneksi putus, aplikasi mencoba menyambung ulang signaling dan memulihkan media melalui ICE restart atau relay TURN bila perlu. `POST /api/calls/{uuid}/session` memperbarui Call Token dan kredensial ICE. Untuk nasabah yang mendapat `409` dengan `activeCallUuid`, aplikasi memakai Customer JWT untuk menyambung kembali ke panggilan tersebut.
5. **Akhiri Panggilan** memakai `POST /api/calls/{uuid}/hang-up`. Layar selesai menampilkan durasi, keperluan, dan status kartu jika dilaporkan agen. Bila agen membuat laporan, event `ticket_created` menampilkan kartu hijau **Nomor laporan** di atas durasi, dengan pengingat untuk menyimpan nomor dan tombol **Salin nomor laporan**. Untuk tamu, nomornya juga langsung tersimpan untuk **Cek laporan**. Kalau pengguna keluar dari layar selesai, koneksi tetap terbuka sampai 60 detik setelah panggilan berakhir, hanya untuk menerima nomor laporan. Untuk nasabah, koneksi itu langsung ditutup saat sesinya berakhir. Mikrofon dan audio sudah mati saat itu. Nomor tidak tersimpan otomatis kalau aplikasi ditutup sebelum laporan dibuat, laporan dibuat setelah 60 detik, atau panggilan berakhir karena terputus. Tamu masih bisa mengeceknya dengan nomor dari CS.
6. Saat laporan dibuat, HP menampilkan notifikasi berisi nomor laporan, tanpa subjeknya. Notifikasi muncul di layar mana pun, termasuk layar panggilan dan ringkasan, dan juga saat aplikasi dikecilkan. Yang terbuka saat notifikasi diketuk:

   | Keadaan | Yang terbuka |
   |---|---|
   | Panggilan masih berjalan | Layar panggilan |
   | Laporan tamu | **Cek laporan** dengan nomor sudah terisi |
   | Laporan nasabah | Detail di **Riwayat laporan** |
   | Laporan nasabah, sesinya sudah berakhir | Form **Masuk** |

   Semua notifikasi dihapus saat pengguna masuk atau sesinya berakhir, supaya laporan satu orang tidak terlihat oleh orang berikutnya.

Pengujian panggilan membutuhkan izin mikrofon dan agen yang siap menerima di konsol wondr Care. Referensi desain ada di proyek FigCraft, halaman **Layar**, frame **03 Beranda** dan **R01–R11**. [Kontrak API hosted](https://wondr-api.azzban.my.id/docs/openapi.yaml)

### ATM dan cabang terdekat

**Beranda → Nearest ATM** membuka peta 8 kantor cabang BNI di sekitar Jakarta Pusat.

- Peta bisa digeser dan di-zoom dengan cubitan, ketuk dua kali, atau tombol **+ / −**.
- Kartu di bawahnya bisa ditarik ke tiga tinggi: kolom cari saja, dua cabang teratas, dan daftar penuh. Daftarnya bisa di-scroll saat kartu penuh. Pencarian membaca nama dan alamat.
- Mengetuk pin atau baris menampilkan alamat, jam buka, telepon, dan **Petunjuk arah** yang membuka Google Maps. Cabang tanpa nomor yang bisa dipastikan memakai BNI Call.
- Dengan izin lokasi, posisi pengguna tampil sebagai titik biru dan cabang diurutkan dari yang terdekat (jarak garis lurus). Tanpa izin, peta dan daftar tetap jalan tanpa jarak.
- Posisi pengguna di-cache 1 menit dan daftar cabang 1 hari ([branchQueries.ts](src/features/branch/branchQueries.ts)), jadi membuka ulang peta tidak mencari lokasi lagi. Gambar peta di-cache oleh WebView sendiri, bukan oleh TanStack Query.

Data cabang ada di [branches.ts](src/features/branch/branches.ts), lengkap dengan sumbernya. Koordinat berasal dari OpenStreetMap. Alamat, telepon, dan jam berasal dari daftar BNI yang sebagian sudah lama dan **belum dikonfirmasi ke cabang**.

Halaman petanya satu string HTML yang ikut bundle aplikasi ([mapHtml.ts](src/features/branch/map/mapHtml.ts)), jadi tampil juga di APK release. Gambar petanya butuh internet dan diambil dari server gratis OpenStreetMap, yang mewajibkan User-Agent aplikasi dan tulisan lisensi di peta. Untuk produksi, ganti `TILE_URL` dengan penyedia yang punya jaminan layanan.

### Bantuan dan laporan

- Tombol kembali dari **Bantuan** menuju **Beranda** saat dibuka lewat **Help** dengan sesi aktif. Dari jalur sebelum login, tombol kembali menuju halaman sambutan.
- **Blokir kartu di wondr** dan **Lupa / reset PIN** langsung membuka **Pengaturan Kartu** saat sesi aktif. Jika pengguna belum login, biometrik yang berhasil membuka Pengaturan Kartu. Tanpa biometrik atau saat token biometrik ditolak, aplikasi membuka form **Masuk**. Login dari form tetap menuju Beranda setelah berhasil. Prompt yang dibatalkan atau koneksi bermasalah menampilkan pesan di Bantuan. Tombol kembali dari Pengaturan Kartu menuju Beranda. Aksi kartu pada layar ini merupakan simulasi UI.
- **Transfer gagal** membuka layar telepon CS dengan **Transaksi gagal** sudah terpilih. Pilihannya masih bisa diganti.
- **Cek laporan** memakai `POST /api/guest/tickets/lookup` dengan `{ ticketNumber, phone }`. Nomor HP harus cocok dengan nomor yang dicatat CS. Jika ditemukan, aplikasi menampilkan status, progres, detail, dan riwayat pembaruan publik. Tanggal target dan ringkasan penyelesaian tampil saat dikirim oleh API.
- **Riwayat laporan** muncul di **Beranda → Help → Bantuan** saat sesi nasabah aktif. Aplikasi membaca daftar berhalaman dari `GET /api/me/tickets` dan detail laporan terpilih dari `GET /api/me/tickets/{ticketNo}` memakai Customer JWT. Detail menampilkan progres, status, dan pembaruan publik. Laporan yang sudah dimuat disimpan di cache memori: dalam 1 menit tampil lagi tanpa request, setelah itu data lama tampil selagi yang baru diambil. Tarik daftar ke bawah untuk memperbarui kapan saja: lingkaran di atas kartu pertama makin penuh saat ditarik, lalu berputar sampai data baru masuk. Kalau pembaruan gagal, data lama tetap tampil dengan pesan **Laporan belum diperbarui** selama 5 detik. Cache dianggap lama setelah telepon CS, dibuang setelah 5 menit tidak dibuka, dan dihapus saat Keluar, Log out, atau sesi berakhir.

## Struktur proyek

Kode dikelompokkan per fitur. Setiap fitur tinggal di satu folder, dan kode yang dipakai bersama dipisah ke `shared/` dan `lib/`.

```text
src/
├── app/                     # Perakitan aplikasi
│   ├── App.tsx              # GestureHandlerRootView, SafeAreaProvider, QueryClientProvider, dan CallProvider
│   ├── GuestTicketSaver.tsx # Menyimpan nomor laporan dari panggilan tamu untuk Cek laporan
│   ├── queryClient.ts       # Cache TanStack Query, dikosongkan saat status login berubah
│   └── navigation/          # AppNavigator (daftar route), routes.ts (nama dan params), navigationRef, NavigationSession, SessionOnly, TicketNotifier (notifikasi laporan)
│       └── routes/          # Pembungkus tiap layar: mengisi props dari store dan params, dan menentukan tujuan kembali
├── features/                # Satu folder per fitur, masing-masing punya index.ts
│   ├── call/                # Telepon CS: layar, API, signaling, media
│   │   ├── api/             # Endpoint REST panggilan dan sesi tamu
│   │   ├── services/        # callController, signaling (Socket.IO), media (mediasoup), audio, lokasi penelepon
│   │   ├── components/      # ReasonOption, ConsentDialog, MicPermissionDialog, CallIllustration, TicketNumberCard
│   │   └── screens/         # callReasonScreen, callWaitingScreen, callScreen
│   ├── card/                # Pengaturan kartu: blokir dan ganti PIN
│   │   ├── cardStore.ts     # useCardStore (Zustand): status kartu simulasi, kembali aktif saat sesi berakhir
│   │   └── components/      # DigitalCard, MenuRow, CardInfoPanel, CardMenu, CardSheetContent
│   ├── auth/                # Halaman sambutan, form masuk, login core-sim, refresh/logout, dan biometrik
│   │   ├── authStore.ts     # useAuthStore (Zustand): signedIn, canEnableBiometrics, biometricsEnabled (tersimpan)
│   │   ├── services/        # customerAuth (sesi, refresh), biometricVault (SecureStore, sidik jari), tokenRevoker (pencabutan)
│   │   └── components/      # LoginPromo
│   ├── home/                # Dashboard, detail rekening, portofolio, dan detail promo (data contoh di data.ts)
│   │   └── components/      # DashboardHeader, AccountSection, AccountCard, PromoSection, PromoCard, TopUps, EntryList
│   ├── branch/              # Peta dan daftar kantor cabang terdekat (data di branches.ts)
│   │   ├── branchQueries.ts # Key, umur cache, dan cara mengambil daftar cabang serta posisi pengguna
│   │   ├── branchSearch.ts  # Jarak, urutan terdekat, dan pencarian
│   │   ├── map/             # mapHtml (halaman Leaflet), mapBridge (pesan peta dan aplikasi), leafletAssets (hasil generator)
│   │   ├── hooks/           # useUserLocation: posisi pengguna dan tombol lokasi
│   │   └── components/      # BranchExplorer (peta dan kartu), BranchMap, BranchList, BranchDetail
│   ├── support/             # Layar Bantuan
│   ├── report/              # Form cek laporan, detail, dan riwayat pembaruan
│   │   ├── reportQueries.ts # Key, umur cache, dan cara mengambil daftar, detail laporan, dan nomor tersimpan
│   │   ├── ticketHistoryApi.ts # Nomor laporan tersimpan di Firestore: ambil, simpan, hapus
│   │   ├── hooks/           # useTicketHistory: nomor tersimpan dan aksinya untuk layar Cek laporan
│   │   └── components/      # TicketHistoryDropdown, ReportContents, ReportListItem, ReportDetailOverlay, ReportListSkeleton, ReportDetailSkeleton
│   └── splash/              # Layar pembuka
├── shared/                  # UI generik dan utilitas; tidak tahu soal fitur apa pun
│   ├── components/          # Komponen UI bertingkat (atomic design), di-re-export oleh index.ts
│   │   ├── atoms/           # Button, PillButton, WondrIcon, AppText, IconTile, Badge, Card, Divider, Brand, PartnerMarks, CarouselDots, SheetHandle, Skeleton, ProgressRing, StatusDot
│   │   ├── molecules/       # TextField, PinInput, ActionTile, StatusCard, ListRow, InfoRow, SectionHeading, InlineAlert, HintCard, ShortcutTile, SearchField, IconLabelButton, SegmentedControl, SwipeButton (tombol yang digeser), Loading/Error/EmptyState, SkeletonGroup, PullToRefreshList
│   │   ├── organisms/       # ScreenHeader (termasuk varian besar), ConfirmDialog, BottomSheetModal, SnapSheet (kartu bawah yang bisa ditarik), ShortcutGrid, HorizontalCarousel, StepProgress, Timeline, ResultView, SheetMessage
│   │   └── templates/       # ScreenTemplate, ScreenFooter
│   ├── hooks/               # useScreenStyles, useAndroidBack, useTimeout, useCooldown, useLatestRef, useCopyToClipboard, useElapsedSeconds, useKeyboardOverlap, useAsyncAction, useAbortableRequest
│   ├── constants/           # Teks tetap bersama (teks legal BNI)
│   ├── theme/               # Warna, font, gambar, gaya global, spacing, radius, typography
│   ├── types/               # Tipe bersama (IconName, Shortcut, CardStatus, dll.)
│   └── utils/               # noop, formatter tanggal, durasi, dan rupiah, penggabungan list, serta hitungan tombol geser
├── lib/                     # Infrastruktur
│   ├── config/              # Alamat backend dan config Firebase
│   ├── firebase/            # getDb: satu-satunya tempat Firebase dimulai
│   ├── http/                # Klien HTTP dan format respons API
│   ├── storage/             # secureStorage: satu-satunya akses ke SecureStore (get, set, remove, penghubung persist)
│   └── device/              # ID perangkat, dan notifications: satu-satunya akses ke expo-notifications
├── testing/                 # Pembantu test: renderScreen dan data palsu. Bukan bagian aplikasi
└── assets/
    ├── fonts/               # Font antarmuka
    └── images/              # Logo, ornamen, dan gambar promo
```

### Global state

Zustand dipakai untuk state yang dibaca beberapa layar atau harus bertahan setelah layarnya ditutup. Contohnya [authStore.ts](src/features/auth/authStore.ts) dan [cardStore.ts](src/features/card/cardStore.ts). Semua store memakai middleware Immer, jadi setter cukup mengubah `state` langsung: `state.status = status`.

| Kebutuhan | Tulis |
|---|---|
| Nilai yang ditampilkan | `useAuthStore(state => state.signedIn)`, satu nilai per selector |
| Nilai di dalam aksi | `useAuthStore.getState().getAuth().signedIn`. Jangan dipakai saat render, karena komponennya tidak ikut diperbarui |
| Mengubah nilai | `setAuth`, hanya dari `customerAuth.ts` |

Aturan saat menambah store:

- Satu store per fitur, di folder fiturnya, dengan setter dan getter di dalam store.
- Di setter, ubah `state` langsung **atau** kembalikan objek baru, jangan dua-duanya. Di luar setter, state tidak boleh diubah.
- Setter hanya dipanggil oleh service fitur itu atau pembungkus route-nya, bukan oleh layar.
- Bukan untuk token, data dari server, isi form, atau params layar.
- `persist` hanya untuk pilihan yang harus diingat setelah aplikasi ditutup. Pilih field-nya dengan `partialize` dan pakai `secureStateStorage` sebagai penyimpanannya. Di `useAuthStore` hanya `biometricsEnabled`; token dan `signedIn` tidak boleh ikut.
- Data tersimpan dibaca secara async (hydration), dan nilainya menimpa state di memori. Aksi yang mengubah field itu harus menunggu hydration selesai, seperti `signIn` di `customerAuth.ts`.

### Data dari server

Data dari server yang perlu di-cache memakai TanStack Query, sedangkan state aplikasi seperti status login tetap di Zustand. Contohnya [reportQueries.ts](src/features/report/reportQueries.ts).

- Query tiap fitur ada di `src/features/<fitur>/<fitur>Queries.ts`, berupa fungsi opsi (`queryOptions` / `infiniteQueryOptions`) yang dipakai layar lewat `useQuery` / `useInfiniteQuery`.
- Teruskan `signal` ke request, supaya request dibatalkan saat layar ditutup.
- Setelah data di server berubah, panggil `invalidateQueries` dengan key fitur itu, misalnya `reportKeys.all`.
- Jangan menyimpan cache ke perangkat dan jangan memasukkan token atau nomor HP ke query key.
- Data belum ada: tampilkan skeleton. Data lama sudah ada: tetap tampilkan selagi diperbarui.

### Data di SecureStore

Semua data yang disimpan di HP terdaftar di [secureStorage.ts](src/lib/storage/secureStorage.ts).

| Kebutuhan | Tulis |
|---|---|
| Membaca | `getSecureItem('deviceId')`, hasilnya `null` kalau belum ada |
| Menyimpan | `setSecureItem('deviceId', value)` |
| Menghapus | `removeSecureItem('deviceId')` |
| Menyimpan store Zustand | `createJSONStorage(() => secureStateStorage('auth'))` di opsi `persist` |

- `expo-secure-store` hanya diimpor di `secureStorage.ts`.
- Untuk data baru, tambahkan satu nama di `SecureItem` dan satu baris di `items`.
- Jangan mengubah key atau opsi yang sudah dirilis, karena data di HP pengguna tidak akan terbaca lagi.
- Token biometrik hanya diakses lewat `BiometricVault`, supaya urutan simpan dan hapusnya terjaga.
- Item milik `persist` hanya ditulis lewat store-nya, karena perubahan langsung di SecureStore tidak terbaca oleh store.
- Fungsi baca, simpan, dan hapus tidak menangkap error. Pemanggil yang menentukan apakah kegagalan boleh diabaikan. `secureStateStorage` mengabaikan kegagalan menulis.

### Menambah layar

1. Buat layarnya di `src/features/<fitur>/screens/` dengan props callback (`onBack`, `onOpen…`). Layar tidak mengimpor React Navigation.
2. Daftarkan nama dan params-nya di `RootStackParamList` (`src/app/navigation/routes.ts`).
3. Tulis pembungkusnya di `src/app/navigation/routes/`. Pakai `navigationRef.navigate` untuk maju dan `backFrom` untuk kembali. Bungkus dengan `SessionOnly` kalau layarnya butuh login.
4. Tambahkan `<Stack.Screen>` di `AppNavigator.tsx`.

Layar tetap hidup saat tertutup layar lain. Kalau layar itu memakai `useAndroidBack` atau punya permintaan yang masih berjalan, batasi dengan `useIsFocused()` dari pembungkusnya.

Setiap layar adalah folder berisi `index.tsx` (komponen) dan `styles.ts` (fungsi `createStyles(u)` yang menyesuaikan ukuran dengan lebar layar). Layar dengan header standar memakai `ScreenTemplate`, yang mengatur safe area, area scroll, keyboard, dan footer.

### Aturan import

- Arah import selalu `app` → `features` → `shared` / `lib`. `shared` dan `lib` tidak boleh mengimpor `features`.
- Import antar-folder tingkat atas memakai alias `@/`, misalnya `@/shared/theme/colors`. Import di dalam folder yang sama memakai path relatif.
- Fitur lain hanya boleh diimpor lewat `index.ts` miliknya, misalnya `import { useCall } from '@/features/call'`. Di dalam fitur sendiri, jangan mengimpor `index.ts`, karena akan terjadi import melingkar.
- Komponen UI generik masuk ke `shared/components` sesuai levelnya (`atoms`, `molecules`, `organisms`, `templates`), walaupun baru dipakai satu fitur. Komponen yang memakai tipe atau data fitur tetap di `features/<fitur>/components`. Aturan lengkapnya ada di [atomic-component-structure.md](docs/atomic-component-structure.md).
- Layar dan komponen fitur mengimpor komponen shared lewat barrel: `import { PillButton, ScreenHeader } from '@/shared/components'`.
- Di dalam `shared/components`, komponen hanya boleh mengimpor level yang sama atau lebih rendah, lewat path file langsung (`../atoms/Button`), bukan lewat barrel.
- Kode non-UI baru masuk ke `shared/` hanya kalau dipakai oleh dua fitur atau lebih. Fitur baru dibuat sebagai folder baru di `features/`.

### Aturan TypeScript

- Mode `strict`. Dilarang memakai `any`, `@ts-ignore`, dan non-null `!`.
- `import type` untuk import yang hanya berisi tipe.
- File berisi JSX memakai `.tsx`. File logika (konstanta, hook, `styles`) memakai `.ts`.

### Testing

Test memakai Jest (preset `jest-expo`) dan React Native Testing Library. Server, SecureStore, lokasi, dan modul native dipalsukan, jadi test jalan tanpa HP, internet, dan `.env`.

| Kebutuhan | Perintah |
|---|---|
| Semua test dengan coverage | `npm test` |
| Satu file atau fitur | `npx jest --coverage=false ReportHistoryScreen` |
| Test berjalan ulang saat file berubah | `npx jest --coverage=false --watch` |

| Bagian | Yang dijaga |
|---|---|
| `app` | Alur lengkap dari login sampai Log out, sesi yang ditolak server, data nasabah A yang tidak boleh terlihat oleh B, dan notifikasi laporan |
| `auth` | Form masuk, biometrik, refresh token, serta data yang boleh disimpan di HP |
| `call` | Keperluan dan persetujuan, izin mikrofon, antrean, sambung ulang, dan ringkasan panggilan |
| `report` | Daftar dan cek laporan, API gagal lalu **Coba lagi**, dan nomor tersimpan |
| `card` | Aturan PIN, ganti PIN, dan blokir kartu |
| `branch`, `support`, `home` | Pencarian cabang, layanan di Bantuan, dan saldo yang disembunyikan |
| `lib`, `shared` | Request dan error HTTP, komponen, hook, dan format |

Aturan saat menambah test:

- Taruh di `__tests__/` milik fiturnya, tanpa subfolder. Nama file mengikuti yang dites, misalnya `CallScreen.test.tsx`.
- Susun dengan `describe` dan `test`, lalu tandai bagiannya dengan komentar Arrange, Act, dan Assert.
- Render layar lewat `renderScreen` dan cari elemen dari teks atau role yang dilihat pengguna.
- Pakai data palsu dari `src/testing/`. Jangan memakai akun, nomor HP, atau token sungguhan.
- Untuk membersihkan mock di test layar, pakai `jest.clearAllMocks()`. `resetAllMocks()` ikut merusak mock bawaan React Native.

## Penyimpanan lokal dan sesi

Penyimpanan lokal di Android dan iOS menggunakan **Expo SecureStore** lewat [secureStorage.ts](src/lib/storage/secureStorage.ts), yang berisi daftar semua data tersimpan. State layar dan data sementara panggilan berada di memori proses aplikasi.

| Data | Lokasi dan masa pakai |
|---|---|
| ID perangkat | SecureStore `wondr.deviceId`. UUID dibuat per instalasi dan dibaca ulang untuk sesi berikutnya. Login dan refresh core-sim mengirimnya sebagai `device_id`, sedangkan bootstrap tamu mengirimnya sebagai `deviceId`. |
| Sesi login aktif | `CustomerAuth` menyimpan access token, refresh token, dan waktu kedaluwarsa access token di memori. Saat alur panggilan meminta access token, aplikasi me-refresh token yang tersisa 30 detik atau kurang. Respons `401` saat mulai telepon juga memicu refresh. Permintaan refresh yang bersamaan memakai operasi yang sama. |
| Login biometrik | Setelah opt-in (satu verifikasi sidik jari), refresh token disimpan di SecureStore `wondr.customer.session` (terenkripsi Android Keystore / iOS Keychain `WHEN_UNLOCKED_THIS_DEVICE_ONLY`, tanpa `requireAuthentication`). `wondr.customer.biometricEnabled` menandai bahwa token tersimpan lengkap. Login biometrik meminta **satu** verifikasi lewat `expo-local-authentication` (biometrik kuat, tanpa fallback PIN), lalu membaca token, memanggil refresh, dan menyimpan token hasil rotasi tanpa prompt. Rotasi token di tengah sesi juga tidak memunculkan prompt. Token tidak terikat secara kriptografis ke sidik jari: sidik jari menjadi gerbang di aplikasi, dan mendaftarkan sidik jari baru tidak otomatis membatalkan token. Token versi lama di `wondr.customer.refresh` tidak dibaca lagi, hanya dihapus; pengguna versi itu masuk dengan kata sandi lalu mengaktifkan biometrik kembali. |
| Pilihan biometrik | SecureStore `wondr.auth`, ditulis otomatis oleh `persist` di `useAuthStore`. Isinya hanya `biometricsEnabled`, yang menentukan apakah sidik jari ditawarkan. Dibaca sekali saat aplikasi dibuka. Kalau nilainya aktif tetapi tokennya tidak ada, login biometrik ditolak dan pilihannya dimatikan. |
| Sesi tamu | Guest JWT ada di memori saat membuat panggilan. Setelah server mengembalikan sesi panggilan, UI dan signaling memakai Call Token. |
| Panggilan aktif | SecureStore `wondr.activeCall` berisi `uuid`, `callToken`, dan `expiresAt`. Rekaman lokal mendukung pemulihan panggilan dan dibersihkan saat panggilan berakhir atau di-reset. Kredensial TURN dan state media berada di memori. |
| Form login dan cek laporan | Nomor HP dan kata sandi hanya berada di state form **Masuk** dan dikosongkan setelah login berhasil. Aplikasi tidak menyimpan riwayat login, akun terakhir, atau nomor HP. Nomor HP untuk cek laporan ada di state layar dan dibersihkan setelah lookup berhasil atau saat keluar. |
| Lokasi pengguna | Cache memori TanStack Query. Dibuang 5 menit setelah layar **ATM & cabang terdekat** ditutup, atau saat sesi berakhir. Dipakai untuk titik biru dan jarak, dan tidak disimpan di perangkat. Gambar peta di area yang dilihat diminta ke OpenStreetMap. Saat menelepon CS, satu posisi dibaca terpisah dan dikirim ke wondr Care. Server menyimpannya di data panggilan, juga setelah panggilan selesai, dan hanya agen yang menjawab yang melihatnya. |
| Nomor laporan tersimpan | Cloud Firestore, di `guest_ticket_history/{ID perangkat}/tickets/{nomor laporan}`. Isinya nomor laporan, status, dan waktu terakhir disimpan atau dicek. Disimpan saat CS membuat laporan untuk panggilan tamu (status awal `CREATED`) dan setiap kali **Cek laporan** tamu berhasil. Nomor HP tidak dikirim. Statusnya bisa tertinggal dari wondr Care sampai laporan dicek lagi. Dihapus dengan tanda silang di daftar. Kalau aplikasi di-uninstall, ID perangkat berganti dan daftar lama tidak bisa dibuka lagi dari aplikasi. |
| Autofill OS | Kolom login memakai `autoComplete` `tel` dan `current-password`, sehingga Autofill atau password manager Android bisa menawarkan menyimpan kredensial. Data itu dikelola OS, dan Log out aplikasi tidak menghapusnya. |

**Log out** lewat tombol di header Beranda meminta konfirmasi dulu ("Keluar dari akun?"). **Batal** atau tombol kembali saat popup terbuka hanya menutup popup. Setelah dikonfirmasi:

- sesi di memori langsung ditutup, sehingga Beranda tidak bisa dibuka lagi lewat tombol kembali;
- `wondr.customer.biometricEnabled`, `wondr.customer.session`, dan sisa `wondr.customer.refresh` (jika ada) dihapus, begitu juga `wondr.activeCall`;
- `biometricsEnabled` di `wondr.auth` menjadi `false`;
- refresh token dicabut lewat `POST /wondr/auth/logout`. Saat offline atau server gagal, pencabutan diulang selama aplikasi terbuka (5 detik, 15 detik, 60 detik, lalu tiap 2 menit) dan setiap aplikasi kembali ke depan. Token tidak disimpan ulang ke perangkat, jadi kalau aplikasi ditutup sebelum berhasil, token kedaluwarsa sendiri di server.

Kalau penghapusan SecureStore gagal, login biometrik tetap dinonaktifkan dan sisa datanya dibersihkan saat aplikasi dibuka lagi. Token yang tersisa tidak pernah dikirim ke server, karena memakai token yang sudah dicabut membuat core-sim mencabut semua sesi nasabah itu. `wondr.deviceId` tidak dihapus. Access token (15 menit) tidak bisa dicabut di server dan hanya dibuang dari memori.

**Keluar** lewat tombol kembali Android di Beranda menampilkan popup "Keluar dari aplikasi?". Setelah dikonfirmasi, sesi di memori ditutup dan aplikasi kembali ke halaman sambutan, tetapi login biometrik **tetap tersedia**, sehingga pengguna bisa masuk lagi dengan sidik jari, termasuk dari **Bantuan → Blokir kartu / Reset PIN**. Kalau biometrik tidak aktif, refresh token dicabut karena tidak ada lagi yang bisa memakainya.

| Data | Keluar (tombol kembali) | Log out (tombol header) |
|---|---|---|
| Sesi di memori (access dan refresh token) | Dihapus | Dihapus |
| `wondr.customer.session` dan `wondr.customer.biometricEnabled` | Dipertahankan | Dihapus |
| `biometricsEnabled` di `wondr.auth` | Dipertahankan | Menjadi `false` |
| `wondr.activeCall` | Dihapus | Dihapus |
| `wondr.deviceId` | Dipertahankan | Dipertahankan |
| Refresh token di server | Dicabut hanya kalau biometrik tidak aktif | Selalu dicabut, dengan retry saat offline |

Login dengan nomor HP dan kata sandi dapat dipakai lagi ketika refresh token ditolak. [CustomerAuth](src/features/auth/services/customerAuth.ts) · [BiometricVault](src/features/auth/services/biometricVault.ts) · [TokenRevoker](src/features/auth/services/tokenRevoker.ts) · [ID perangkat](src/lib/device/deviceId.ts) · [Penyimpanan panggilan](src/features/call/services/activeCallStore.ts)

## Batasan yang diketahui

- Android adalah target verifikasi saat ini. Login biometrik sudah dites di HP Android 11. Verifikasi iOS dan uji audio dua arah alur nasabah di HP fisik masih terbuka.
- Sesi login tidak bertahan setelah aplikasi ditutup. Pengguna masuk lagi dengan sidik jari atau kata sandi.
- Status blokir kartu hanya ada di memori, jadi kartu aktif lagi setelah sesi berakhir atau aplikasi ditutup.
- Test otomatis tidak mencakup audio panggilan (WebRTC), dialog sidik jari dan izin Android, serta peta yang sebenarnya. Bagian itu dicek di HP. Pembungkus route untuk kartu belum punya test, dan yang untuk telepon baru dites di bagian keluar dari panggilan.
- APK debug dari laptop dan APK dari EAS tidak bisa terpasang bersamaan, karena package ID-nya sama.
- Notifikasi laporan hanya muncul selama aplikasi masih berjalan, sampai 60 detik setelah panggilan. Kalau aplikasi ditutup atau dibekukan Android untuk menghemat baterai, notifikasinya tidak muncul. Untuk itu dibutuhkan push dari backend.
- Panggilan bisa terputus kalau aplikasi masuk ke background, karena belum ada foreground service.
- Fitur telepon tidak berjalan di web.

## Dokumen

| Dokumen | Isi |
|---|---|
| [atomic-component-structure.md](docs/atomic-component-structure.md) | Aturan level komponen di `shared/components` |
| [refactor-report.md](docs/refactor-report.md) | Temuan duplikasi komponen, fungsi, dan hooks sebelum refactor (21 Desember 2026) |
| [Kontrak API wondr Care](https://wondr-api.azzban.my.id/docs/openapi.yaml) | Endpoint telepon CS dan laporan |

Rencana kerja di folder `execution_plans/` hanya ada di laptop pengembang dan tidak di-commit.

## Menghubungkan FigCraft ke MCP di Windows

Hanya untuk yang mengerjakan desain. File desain ada di folder `design/`, yang tidak di-commit. Sesuaikan path di bawah dengan lokasi FigCraft di laptopmu.

1. Simpan perubahan desain dan tutup FigCraft jika sedang terbuka. Jalankan kembali dari PowerShell agar FigCraft membuka port kontrol `47800`.

   ```powershell
   & 'D:\APLIKASI\FigCraft\figcraft.exe' --control 47800
   ```

2. Di jendela FigCraft yang baru, buka `design/wondr_react_native.figcraft`. Biarkan jendela tersebut terbuka.
3. Tambahkan server MCP bernama `figcraft` di klien MCP (misalnya Codex). Isi command dengan `D:/APLIKASI/FigCraft/figcraft-cli.exe` dan argumen `mcp`, `--attach`, `47800`. Jika sudah ada konfigurasi `figcraft`, sesuaikan argumennya dengan port yang dipakai saat membuka aplikasi, lalu muat ulang klien.

   Untuk mengetes dari PowerShell, panggil CLI melalui path lengkap agar bisa dijalankan tanpa mengubah `PATH`.

   ```powershell
   & 'D:\APLIKASI\FigCraft\figcraft-cli.exe' mcp --attach 47800
   ```

   Jika muncul `figcraft MCP server (attached to the FigCraft app at 127.0.0.1:47800) on stdio`, koneksi berhasil. Tekan **Ctrl+C** untuk menutup tes manual. Saat memakai klien MCP, klien menjalankan proses CLI sendiri.

Kalau koneksi gagal, cek apakah FigCraft sudah membuka port dari terminal PowerShell lain.

```powershell
Test-NetConnection -ComputerName 127.0.0.1 -Port 47800 -InformationLevel Quiet
```

Jika hasilnya `False`, jalankan ulang FigCraft dengan `--control 47800`. Jika memakai port lain, samakan nilainya di `--control`, `--attach`, dan perintah cek port.

## Sumber aset

- Logo WONDR, font TT Interphases Pro, dan gambar kartu yang memuat logo TapCash dari [situs WONDR](https://wondr.bni.co.id/).
- Ilustrasi akhir tahun dan logo BNI dari [BNI Experience](https://bniexperience.bni.co.id/promo/detail/rayakan-akhir-tahun-lebih-seru-selalu-ada-caranya-bersama-bni-flebhv).
- Logo Danantara dari [media kit Danantara](https://www.danantaraindonesia.co.id/media-center/asset).
- Logo QRIS dan LinkAja dari Wikimedia Commons. [QRIS](https://commons.wikimedia.org/wiki/File:Logo_QRIS.svg) · [LinkAja](https://commons.wikimedia.org/wiki/File:LinkAja.svg)
- Foto kota pada kartu [promo ST017](https://bni.co.id/en-us/home/promotionevents/promoperbankan/articleid/28970) memakai aset pengganti [st017-city.png](src/assets/images/st017-city.png) dari ImageGen bawaan.

Prompt pembuatan foto kota

> Generate only a small editorial photo asset for the right half of a banking promo card. Use case: ads-marketing. Portrait 4:5 crop. Bright, slightly dreamy aerial architectural photography of a modern Indonesian coastal city masterplan, as seen from an elevated viewpoint. Pale clear blue sky with white clouds takes the top 50%; below it a bay with distant hazy blue hills and a white cable-stayed bridge on the left; a compact group of glass towers including two narrow blue high-rises in the center-right, several tan mid-rise buildings, landscaped urban blocks and curving roads, green parks and red-roof low-rise housing in the lower half. Morning daylight, natural photographic detail, soft blue and warm beige, realistic corporate real-estate photography. No lettering, logos, overlays, or watermark.
