export function validatePin(pin: string): string {
  if (pin.length !== 6) return 'PIN harus 6 digit.';
  if (/^(\d)\1+$/.test(pin)) return 'PIN tidak boleh angka yang sama semua.';
  if ('0123456789'.includes(pin) || '9876543210'.includes(pin)) return 'PIN tidak boleh berurutan.';
  return '';
}
