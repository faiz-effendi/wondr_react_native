import type { ImageSourcePropType } from 'react-native';
import { colors } from '@/shared/theme/colors';
import { images } from '@/shared/theme/images';
import type { IconName } from '@/shared/types';

/** Static demo data for the dashboard; there is no account or promo API behind these screens. */

const rupiah = new Intl.NumberFormat('id-ID');

/** 12450000 → "Rp12.450.000" (the sign is added by the caller). */
export function formatRupiah(amount: number): string {
  return `Rp${rupiah.format(Math.abs(amount))}`;
}

export interface Account {
  id: string;
  name: string;
  number: string;
  balance: number;
  primary: boolean;
  color: string;
  /** Light text on a dark card. */
  lightText: boolean;
}

export const accounts: Account[] = [
  { id: 'taplus-pegawai', name: 'TAPLUS PEGAWAI BNI', number: '0000000042', balance: 12450000, primary: true, color: colors.orange, lightText: false },
  { id: 'taplus-bisnis', name: 'TAPLUS BISNIS', number: '0000000057', balance: 5550000, primary: false, color: '#315DD6', lightText: true },
];

export const accountActions: { label: string; icon: IconName }[] = [
  { label: 'Transfer', icon: 'bank-transfer' },
  { label: 'Mutasi', icon: 'receipt-text-outline' },
  { label: 'Top-up', icon: 'wallet-plus-outline' },
  { label: 'Bayar', icon: 'qris-scan' },
];

export interface ListEntry {
  id: string;
  icon: IconName;
  tint: string;
  title: string;
  subtitle: string;
  /** Right-hand text, e.g. an amount. */
  trailing: string;
  /** Money coming in is shown in green. */
  positive?: boolean;
}

export const transactions: ListEntry[] = [
  { id: 'gaji', icon: 'arrow-bottom-left', tint: '#D3ECD4', title: 'Gaji Desember', subtitle: '10 Des 2026 · 08.12', trailing: '+Rp8.500.000', positive: true },
  { id: 'transfer', icon: 'arrow-top-right', tint: colors.peach, title: 'Transfer ke Budi Santoso', subtitle: '9 Des 2026 · 19.40', trailing: '-Rp350.000' },
  { id: 'qris', icon: 'qris-scan', tint: '#FFE7A3', title: 'QRIS · Kopi Kenangan', subtitle: '9 Des 2026 · 07.55', trailing: '-Rp32.000' },
  { id: 'gopay', icon: 'wallet-plus-outline', tint: colors.lighterTurquoise, title: 'Top-up GoPay', subtitle: '8 Des 2026 · 21.03', trailing: '-Rp100.000' },
  { id: 'cashback', icon: 'arrow-bottom-left', tint: '#D3ECD4', title: 'Cashback ST017', subtitle: '7 Des 2026 · 10.00', trailing: '+Rp150.000', positive: true },
];

export const portfolio = {
  total: 'Rp58,2 Juta',
  composition: [
    { label: 'Tabungan', percent: 62, amount: 'Rp36.084.000', color: colors.orange },
    { label: 'Deposito', percent: 25, amount: 'Rp14.550.000', color: colors.turquoise },
    { label: 'Reksa dana', percent: 13, amount: 'Rp7.566.000', color: colors.violet },
  ],
  products: [
    { id: 'p-pegawai', icon: 'credit-card-check-outline', tint: colors.peach, title: 'TAPLUS PEGAWAI BNI', subtitle: 'Tabungan · 0000000042', trailing: 'Rp30.534.000' },
    { id: 'p-bisnis', icon: 'credit-card-check-outline', tint: '#C9D6FB', title: 'TAPLUS BISNIS', subtitle: 'Tabungan · 0000000057', trailing: 'Rp5.550.000' },
    { id: 'p-deposito', icon: 'lock', tint: colors.lighterTurquoise, title: 'Deposito BNI 6 bulan', subtitle: 'Jatuh tempo 12 Mar 2027', trailing: 'Rp14.550.000' },
    { id: 'p-reksa', icon: 'chart-pie-outline', tint: colors.lilac, title: 'BNI-AM Dana Likuid', subtitle: 'Reksa dana pasar uang', trailing: 'Rp7.566.000' },
  ] satisfies ListEntry[],
};

export type PromoArtwork =
  | { kind: 'photo'; source: ImageSourcePropType }
  /** A logo on a round backdrop. `width` and `height` are in design points (unit 1). */
  | { kind: 'logo'; source: ImageSourcePropType; disc: string; width: number; height: number };

export interface Promo {
  id: string;
  /** Card copy; `\n` marks the line breaks of the card. */
  title: string;
  subtitle: string;
  date: string;
  background: string;
  pill: string;
  artwork: PromoArtwork;
  /** Detail screen. */
  fullTitle: string;
  period: string;
  about: string;
  terms: string[];
}

export const promos: Promo[] = [
  {
    id: 'st017', title: 'Beli ST017,\nCashback s.d\nRp15 Juta', subtitle: 'ST017', date: '6 Nov - 2 Des',
    background: colors.peach, pill: colors.lightOrange, artwork: { kind: 'photo', source: images.city },
    fullTitle: 'Beli ST017, Cashback s.d Rp15 Juta', period: '6 Nov - 2 Des 2026',
    about: 'Investasi Sukuk Tabungan ST017 lewat wondr dan dapatkan cashback hingga Rp15 juta sesuai nominal pembelian.',
    terms: [
      'Minimal pembelian Rp1.000.000.',
      'Cashback masuk ke rekening utama paling lambat 14 hari kerja setelah masa penawaran.',
      'Berlaku untuk nasabah perorangan dengan SID aktif.',
      'Satu nasabah satu kali cashback.',
    ],
  },
  {
    id: 'akhir-tahun', title: 'Rayain Akhir\nTahun, Hemat\ns.d Rp2,6 Juta', subtitle: 'QRIS & Kartu BNI', date: '25 Nov - 10 Jan',
    background: colors.lime, pill: '#C8DB4F', artwork: { kind: 'photo', source: images.loginBanner },
    fullTitle: 'Rayain Akhir Tahun, Hemat s.d Rp2,6 Juta', period: '25 Nov 2026 - 10 Jan 2027',
    about: 'Belanja akhir tahun pakai QRIS wondr atau Kartu Debit BNI di merchant pilihan dan kumpulkan hematnya sampai Rp2,6 juta.',
    terms: [
      'Berlaku di merchant yang berpartisipasi.',
      'Diskon maksimal Rp100.000 per transaksi.',
      'Maksimal 26 transaksi per nasabah selama periode.',
      'Tidak bisa digabung dengan promo lain.',
    ],
  },
  {
    id: 'tapcash', title: 'Top-up TapCash\nGratis Biaya\nAdmin', subtitle: 'TapCash BNI', date: '1 - 31 Des',
    background: colors.lightTurquoise, pill: colors.turquoise,
    artwork: { kind: 'logo', source: images.tapcash, disc: colors.orange, width: 86, height: 17 },
    fullTitle: 'Top-up TapCash Gratis Biaya Admin', period: '1 - 31 Des 2026',
    about: 'Isi saldo TapCash dari wondr tanpa biaya admin selama Desember. Cocok untuk tol, KRL, dan parkir.',
    terms: [
      'Minimal top-up Rp20.000.',
      'Berlaku untuk top-up lewat menu TapCash di wondr.',
      'Maksimal 10 kali top-up gratis per bulan.',
      'Saldo TapCash maksimal Rp2.000.000.',
    ],
  },
  {
    id: 'qris', title: 'Bayar pakai\nQRIS, Cashback\n20%', subtitle: 'QRIS wondr', date: '1 - 15 Des',
    background: '#FFE7A3', pill: colors.yellow,
    artwork: { kind: 'logo', source: images.qris, disc: colors.white, width: 96, height: 36 },
    fullTitle: 'Bayar pakai QRIS, Cashback 20%', period: '1 - 15 Des 2026',
    about: 'Scan QRIS di mana saja pakai wondr dan dapat cashback 20% untuk transaksi pertamamu setiap hari.',
    terms: [
      'Cashback maksimal Rp20.000 per hari.',
      'Minimal transaksi Rp25.000.',
      'Berlaku untuk transaksi pertama setiap hari.',
      'Cashback masuk dalam 3 hari kerja.',
    ],
  },
  {
    id: 'luar-negeri', title: 'Kirim ke Luar\nNegeri, Kurs\nSpesial', subtitle: 'Overseas Transfer', date: '1 Des - 31 Jan',
    background: '#FDD9FF', pill: '#F6A6F7',
    artwork: { kind: 'logo', source: images.icons['earth-arrow-right'], disc: colors.white, width: 64, height: 64 },
    fullTitle: 'Kirim ke Luar Negeri, Kurs Spesial', period: '1 Des 2026 - 31 Jan 2027',
    about: 'Kirim uang ke lebih dari 100 negara dari wondr dengan kurs spesial dan biaya transfer lebih hemat.',
    terms: [
      'Berlaku untuk mata uang USD, SGD, AUD, JPY, dan EUR.',
      'Minimal pengiriman setara USD 100.',
      'Kurs spesial berlaku saat transaksi diproses.',
      'Biaya bank penerima dapat berlaku.',
    ],
  },
];
