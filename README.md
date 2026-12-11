# wondr by BNI Demo

Prototipe React Native (Expo SDK 58) untuk pembelajaran internal. Tampilannya meniru aplikasi wondr by BNI dan memakai nama serta nomor rekening contoh.

Fitur utama:

- Splash, login dengan sidik jari, dan dashboard.
- Halaman **Bantuan** dengan layanan blokir kartu dan ganti PIN.
- **Telepon CS (VoIP)** untuk pengguna yang belum login: pilih keperluan (tanpa nama atau nomor HP), tunggu di antrian, lalu bicara dua arah dengan agen CS lewat backend wondr Care.

## Teknologi

| Bagian | Yang dipakai |
|---|---|
| Framework | Expo SDK 58, React Native 0.88 (New Architecture, Hermes), React 19 |
| Bahasa | TypeScript 6, mode `strict` |
| Navigasi | `useState` sederhana di `AppNavigator` (tanpa library navigasi) |
| VoIP | `react-native-webrtc`, `mediasoup-client`, `socket.io-client`, `react-native-incall-manager` |
| Penyimpanan | `expo-secure-store` (ID perangkat dan panggilan aktif) |
| Backend | wondr Care, `https://wondr-api.azzban.my.id` (lihat [src/lib/config/env.ts](src/lib/config/env.ts)) |

## Prasyarat

- Node.js 22.13+ (seri 22), 24.3+ (seri 24), atau 26+.
- Android SDK dan JDK 17 untuk build Android.
- HP Android dengan **USB debugging** aktif, terhubung lewat kabel USB.

## Menjalankan proyek

Aplikasi ini memakai modul native (`react-native-webrtc`), jadi **tidak bisa dibuka di Expo Go**. Gunakan development build.

**Build pertama kali**, atau setiap kali dependensi native atau `app.json` berubah:

```sh
npm ci
npx expo prebuild --platform android --no-install --no-clean
npm run android:dev
```

`npm run android:dev` mem-build APK debug, memasangnya ke HP, lalu menjalankan Metro. Expo menyiapkan USB forwarding dan membuka aplikasi dengan alamat Metro localhost.

**Sehari-hari**, setelah APK sudah terpasang:

```sh
npm run start:dev
```

Sambungkan HP lewat USB dan tekan **a** di terminal Metro. Expo menyiapkan USB forwarding saat membuka aplikasi. Saat dibuka lewat ikon, development build Android mencoba `http://localhost:8081` dan kembali ke Expo Dev Launcher jika Metro belum bisa dijangkau.

APK debug tidak membawa kode JavaScript di dalamnya. Kodenya selalu diambil dari Metro di laptop, jadi Metro harus tetap berjalan selama aplikasi dipakai.

Folder `android/` dan `ios/` dibuat oleh `prebuild` dan tidak di-commit.

### Kalau muncul "There was a problem loading the project"

Error `java.net.ConnectException: Failed to connect to /10.x.x.x` artinya HP tidak bisa menjangkau Metro di laptop. Penyebab yang umum:

- Wi-Fi laptop berprofil **Public**, sehingga Windows Firewall memblokir port 8081.
- Jaringan kantor atau kampus memakai *client isolation*, sehingga perangkat di Wi-Fi yang sama tidak bisa saling terhubung.

Sambungkan kembali kabel USB dan tekan **a** di terminal Metro untuk membuka alamat localhost dan memasang ulang forwarding.

### Perintah lain

| Perintah | Fungsi |
|---|---|
| `npm run typecheck` | Cek tipe TypeScript. Jalankan sebelum commit |
| `npm run web` | Preview tampilan di browser. Fitur telepon tidak berjalan di web |
| `npx expo start --dev-client --clear` | Jalankan Metro sambil membersihkan cache, misalnya setelah memindah file |

## Alur demo

1. **Splash** tampil sekitar 1,3 detik setelah font siap, lalu otomatis pindah ke halaman login.
2. **Login** meminta verifikasi sidik jari, lalu membuka dashboard. Di web, atau di perangkat tanpa sensor saat mode dev, verifikasi diganti dialog simulasi.
3. **Dashboard** bisa digulir untuk melihat promo dan top-up. Tombol QRIS tetap terlihat di bawah layar. Tombol kembali Android membawa kembali ke halaman login.
4. **Bantuan → Blokir kartu di wondr / Lupa / reset PIN**: verifikasi sidik jari, lalu **Pengaturan Kartu** terbuka dengan kartu digital, menu Ganti PIN, dan menu Blokir. Setiap aksi melewati popup verifikasi dan popup selesai.
5. **Bantuan → Telepon bebas pulsa**:
   1. Pilih keperluan (Pertanyaan umum, Kendala login, Blokir kartu, atau Laporan penipuan), lalu tekan **Telepon Sekarang**. Tamu tidak mengisi nama atau nomor HP: `POST /api/guest/session` hanya mengirim `deviceId` (backend commit `d6bcac2`).
   2. Layar **Menghubungkan ke CS…** menampilkan keperluan dan posisi antrian. **Batalkan Panggilan** langsung kembali ke Bantuan. Jika CS sibuk atau panggilan gagal dimulai, tampil layar dengan **Coba Lagi** dan **Kembali**.
   3. Saat agen CS menjawab, layar panggilan terbuka dengan timer, info panggilan, tombol Speaker, Bisukan, dan **Akhiri Panggilan**. Persetujuan rekaman muncul sebagai dialog; menolak tidak mengakhiri panggilan.
   4. Setelah panggilan selesai, layar menampilkan durasi, keperluan, dan status kartu (jika diblokir saat panggilan). Jika agen CS membuat laporan, **Nomor laporan** tampil di kartu hijau di atasnya, dengan tombol **Salin nomor laporan**. Nomor ini dipakai di **Bantuan → Cek laporan**. Tombol salin memakai `expo-clipboard`, sebuah native module, jadi setelah menarik perubahan ini dev client perlu di-build ulang sekali dengan `npm run android:dev`.

   Desainnya ada di `design/wondr-komponen.figcraft`, halaman **Layar**, frame R00–R10.

   Untuk mencoba alur ini, harus ada agen CS yang online di konsol agen wondr Care. Izin mikrofon juga harus diberikan.

## Struktur proyek

Kode dikelompokkan per fitur. Setiap fitur tinggal di satu folder, dan kode yang dipakai bersama dipisah ke `shared/` dan `lib/`.

```text
src/
├── app/                     # Perakitan aplikasi
│   ├── App.tsx              # SafeAreaProvider + CallProvider
│   └── navigation/          # AppNavigator dan daftar nama layar (screens.ts)
├── features/                # Satu folder per fitur, masing-masing punya index.ts
│   ├── call/                # Telepon CS: layar, API, signaling, media
│   │   ├── api/             # Endpoint REST panggilan dan sesi tamu
│   │   ├── services/        # callController, signaling (Socket.IO), media (mediasoup), audio
│   │   ├── components/      # StatusCard, InfoCard, ReasonOption, ActionTile, ConsentDialog, CallIllustration
│   │   └── screens/         # callReasonScreen, callWaitingScreen, callScreen
│   ├── card/                # Pengaturan kartu: blokir dan ganti PIN
│   ├── auth/                # Layar login
│   ├── home/                # Dashboard
│   ├── support/             # Layar Bantuan
│   └── splash/              # Layar pembuka
├── shared/                  # Dipakai lebih dari satu fitur, tidak tahu soal fitur apa pun
│   ├── components/          # Button, PillButton, ScreenHeader, BottomSheetModal, PinInput, WondrIcon, dll.
│   ├── hooks/               # useScreenStyles, useBiometricAuth
│   ├── theme/               # Warna, font, gambar, dan gaya global
│   └── types/               # Tipe bersama (IconName, Shortcut, CardStatus, dll.)
├── lib/                     # Infrastruktur
│   ├── config/              # Alamat backend
│   ├── http/                # Klien HTTP dan format respons API
│   └── device/              # ID perangkat
└── assets/
    ├── fonts/               # Font antarmuka
    └── images/              # Logo, ornamen, dan gambar promo
```

Setiap layar adalah folder berisi `index.tsx` (komponen) dan `styles.ts` (fungsi `createStyles(u)` yang menyesuaikan ukuran dengan lebar layar).

### Aturan import

- Arah import selalu `app` → `features` → `shared` / `lib`. `shared` dan `lib` tidak boleh mengimpor `features`.
- Import antar-folder tingkat atas memakai alias `@/`, misalnya `@/shared/components/Button`. Import di dalam folder yang sama memakai path relatif.
- Fitur lain hanya boleh diimpor lewat `index.ts` miliknya, misalnya `import { useCall } from '@/features/call'`. Di dalam fitur sendiri, jangan mengimpor `index.ts`, karena akan terjadi import melingkar.
- Kode baru masuk ke `shared/` hanya kalau dipakai oleh dua fitur atau lebih. Fitur baru dibuat sebagai folder baru di `features/`.

### Aturan TypeScript

- Mode `strict`. Dilarang memakai `any`, `@ts-ignore`, dan non-null `!`.
- `import type` untuk import yang hanya berisi tipe.
- File berisi JSX memakai `.tsx`. File logika (konstanta, hook, `styles`) memakai `.ts`.

## Dokumen perencanaan

Folder [execution_plans/](execution_plans/) berisi rencana kerja yang dipakai saat mengembangkan proyek ini:

| Dokumen | Isi |
|---|---|
| [feat_voip/voip_GUEST_execution_plan.md](execution_plans/feat_voip/voip_GUEST_execution_plan.md) | Rencana fitur telepon CS untuk tamu (Part A) dan pengguna login (Part B, belum dikerjakan) |
| [feat_voip/voip_mobile_api_contract.md](execution_plans/feat_voip/voip_mobile_api_contract.md) | Kontrak API backend wondr Care untuk aplikasi mobile |
| [feat_voip/ticket_number_copy_execution_plan.md](execution_plans/feat_voip/ticket_number_copy_execution_plan.md) | Rencana kartu nomor laporan yang bisa disalin di layar panggilan selesai |
| [refactor/folder_restructure_execution_plan.md](execution_plans/refactor/folder_restructure_execution_plan.md) | Rencana restrukturisasi folder ke model per fitur |
| [js_ke_ts/execution_plan.md](execution_plans/js_ke_ts/execution_plan.md) | Rencana migrasi JavaScript ke TypeScript |

## Batasan yang diketahui

- Hanya Android yang sudah diuji. iOS belum diverifikasi.
- Panggilan bisa terputus kalau aplikasi masuk ke background, karena belum ada foreground service.
- Fitur telepon tidak berjalan di web.
- Telepon untuk pengguna yang sudah login (Part B) belum dikerjakan.

## Sumber aset

- Logo WONDR, font TT Interphases Pro, dan gambar kartu yang memuat logo TapCash dari [situs WONDR](https://wondr.bni.co.id/).
- Ilustrasi akhir tahun dan logo BNI dari [BNI Experience](https://bniexperience.bni.co.id/promo/detail/rayakan-akhir-tahun-lebih-seru-selalu-ada-caranya-bersama-bni-flebhv).
- Logo Danantara dari [media kit Danantara](https://www.danantaraindonesia.co.id/media-center/asset).
- Logo QRIS dan LinkAja dari Wikimedia Commons. [QRIS](https://commons.wikimedia.org/wiki/File:Logo_QRIS.svg) · [LinkAja](https://commons.wikimedia.org/wiki/File:LinkAja.svg)
- Foto kota pada kartu [promo ST017](https://bni.co.id/en-us/home/promotionevents/promoperbankan/articleid/28970) memakai aset pengganti [st017-city.png](src/assets/images/st017-city.png) dari ImageGen bawaan.

Prompt pembuatan foto kota

> Generate only a small editorial photo asset for the right half of a banking promo card. Use case: ads-marketing. Portrait 4:5 crop. Bright, slightly dreamy aerial architectural photography of a modern Indonesian coastal city masterplan, as seen from an elevated viewpoint. Pale clear blue sky with white clouds takes the top 50%; below it a bay with distant hazy blue hills and a white cable-stayed bridge on the left; a compact group of glass towers including two narrow blue high-rises in the center-right, several tan mid-rise buildings, landscaped urban blocks and curving roads, green parks and red-roof low-rise housing in the lower half. Morning daylight, natural photographic detail, soft blue and warm beige, realistic corporate real-estate photography. No lettering, logos, overlays, or watermark.
