# wondr by BNI Demo

Prototipe React Native dengan Expo SDK 58 untuk pembelajaran internal. Tampilan mengacu pada tiga screenshot WONDR yang diberikan. Dashboard memakai nama dan nomor rekening contoh.

## Menjalankan proyek

Gunakan Node.js 22.13 atau yang lebih baru di seri 22, atau Node.js 24.3 atau yang lebih baru di seri 24. Jalankan dari folder proyek.

```sh
npm ci
npm start
```

Pindai kode QR dengan Expo Go yang mendukung SDK 58. Untuk emulator Android yang sudah berjalan, tekan `a` atau gunakan `npm run android`. Untuk preview browser, gunakan `npm run web`.

Proyek memakai TypeScript dengan mode `strict`. File berisi JSX memakai ekstensi `.tsx`, file logika (konstanta, hook, `styles`) memakai `.ts`. Jalankan `npm run typecheck` untuk memeriksa tipe sebelum commit.

## Development build (VoIP)

Fitur telepon CS (VoIP) memakai modul native `react-native-webrtc`, jadi **tidak bisa dijalankan di Expo Go**. Gunakan development build. Butuh Android SDK, JDK 17, dan HP Android yang terhubung lewat USB dengan USB debugging aktif.

```sh
npx expo prebuild --platform android --clean
npm run android:dev      # build + install dev client ke HP
npm run start:dev        # jalankan Metro untuk dev client (setelah build pertama)
```

Folder `android/` dan `ios/` dibuat oleh `prebuild` dan tidak di-commit. Backend VoIP: `https://wondr-api.azzban.my.id` (lihat `src/lib/config/env.ts`). Fitur telepon tidak didukung di target web.

## Alur demo

1. Splash tampil sekitar 1,3 detik setelah font siap, lalu otomatis beralih ke halaman login.
2. **Login** meminta verifikasi sidik jari lalu membuka dashboard. Di web atau perangkat tanpa sensor saat mode dev, verifikasi diganti dialog simulasi.
3. Tombol fitur memberi efek tekan. Dashboard dapat digulir untuk melihat promo dan top-up. Tombol QRIS tetap terlihat di bawah layar saat dashboard digulir.
4. Tombol kembali Android dari dashboard membuka halaman login.
5. Dari halaman login, ikon bantuan membuka **Bantuan**. Pilih **Blokir kartu di wondr** atau **Lupa / reset PIN**, verifikasi sidik jari, lalu **Pengaturan Kartu** terbuka dengan kartu digital, menu Ganti PIN, dan menu Blokir. Setiap aksi melewati popup verifikasi dan popup selesai.

## Struktur proyek

Struktur dikelompokkan per fitur. Rencana lengkapnya ada di [folder_restructure_execution_plan.md](execution_plans/refactor/folder_restructure_execution_plan.md).

```text
src/
├── app/                     # Perakitan aplikasi
│   ├── App.tsx              # SafeAreaProvider + CallProvider
│   └── navigation/          # AppNavigator dan nama layar (screens.ts)
├── features/                # Satu folder per fitur, masing-masing punya index.ts
│   ├── call/                # Telepon ke CS: layar, form tamu, API, signaling, media
│   ├── card/                # Pengaturan kartu: blokir dan ganti PIN
│   ├── auth/                # Layar login dan biometrik
│   ├── home/                # Dashboard
│   ├── support/             # Layar Bantuan
│   └── splash/              # Layar pembuka
├── shared/                  # Dipakai lebih dari satu fitur, tidak tahu soal fitur apa pun
│   ├── components/          # Button, BottomSheetModal, WondrIcon, dan komponen umum lain
│   ├── hooks/               # useScreenStyles, useBiometricAuth
│   ├── theme/               # Warna, font, gambar, dan gaya global
│   └── types/               # Tipe bersama (IconName, Shortcut, CardStatus, dll.)
├── lib/                     # Infrastruktur: konfigurasi, klien HTTP, ID perangkat
└── assets/
    ├── fonts/               # Font antarmuka
    └── images/              # Logo, ornamen, dan gambar promo
```

Aturan singkat:

- Arah import: `app` → `features` → `shared` / `lib`. `shared` dan `lib` tidak boleh mengimpor `features`.
- Antar-folder tingkat atas pakai alias `@/` (contoh `@/shared/components/Button`). Di dalam folder yang sama pakai path relatif.
- Fitur lain hanya boleh diimpor lewat `index.ts` miliknya (contoh `@/features/call`). Di dalam fitur sendiri, jangan impor `index.ts`.
- Kode masuk ke `shared/` hanya kalau dipakai oleh dua fitur atau lebih. Fitur baru dibuat sebagai folder baru di `features/`.

## Sumber aset

- Logo WONDR, font TT Interphases Pro, dan gambar kartu yang memuat logo TapCash dari [situs WONDR](https://wondr.bni.co.id/).
- Ilustrasi akhir tahun dan logo BNI dari [BNI Experience](https://bniexperience.bni.co.id/promo/detail/rayakan-akhir-tahun-lebih-seru-selalu-ada-caranya-bersama-bni-flebhv).
- Logo Danantara dari [media kit Danantara](https://www.danantaraindonesia.co.id/media-center/asset).
- Logo QRIS dan LinkAja dari Wikimedia Commons. [QRIS](https://commons.wikimedia.org/wiki/File:Logo_QRIS.svg) · [LinkAja](https://commons.wikimedia.org/wiki/File:LinkAja.svg)
- Foto kota pada kartu [promo ST017](https://bni.co.id/en-us/home/promotionevents/promoperbankan/articleid/28970) memakai aset pengganti [st017-city.png](src/assets/images/st017-city.png) dari ImageGen bawaan.

Prompt pembuatan foto kota

> Generate only a small editorial photo asset for the right half of a banking promo card. Use case: ads-marketing. Portrait 4:5 crop. Bright, slightly dreamy aerial architectural photography of a modern Indonesian coastal city masterplan, as seen from an elevated viewpoint. Pale clear blue sky with white clouds takes the top 50%; below it a bay with distant hazy blue hills and a white cable-stayed bridge on the left; a compact group of glass towers including two narrow blue high-rises in the center-right, several tan mid-rise buildings, landscaped urban blocks and curving roads, green parks and red-roof low-rise housing in the lower half. Morning daylight, natural photographic detail, soft blue and warm beige, realistic corporate real-estate photography. No lettering, logos, overlays, or watermark.
