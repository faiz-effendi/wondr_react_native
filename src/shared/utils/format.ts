const dateFormat = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', year: 'numeric' });
const timeFormat = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

export function formatDate(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '—';
  return `${dateFormat.format(date)}, ${timeFormat.format(date).replace(':', '.')} WIB`;
}

export function formatDuration(totalSeconds: number): string {
  return [Math.floor(totalSeconds / 60), totalSeconds % 60]
    .map((value) => String(value).padStart(2, '0'))
    .join(':');
}

const rupiah = new Intl.NumberFormat('id-ID');

/** 12450000 → "Rp12.450.000" (the sign is added by the caller). */
export function formatRupiah(amount: number): string {
  return `Rp${rupiah.format(Math.abs(amount))}`;
}
