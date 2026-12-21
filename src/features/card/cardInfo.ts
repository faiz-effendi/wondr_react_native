export const cardInfo = {
  holder: 'RAKA PRATAMA',
  number: '5371081244552468',
  expiry: '12/29',
  type: 'Debit Platinum',
  account: 'TAPLUS PEGAWAI BNI',
  accountNumber: '0000000042',
  dailyLimit: 'Rp10.000.000',
};

export function formatCardNumber(number: string, masked = true): string {
  const groups = number.match(/.{1,4}/g) ?? [];
  if (!masked) return groups.join(' ');
  return groups.map((group, index) => (index === 1 || index === 2 ? '••••' : group)).join(' ');
}

/** "•••• 2468": the last four digits, as the card sheets show them. */
export function maskedCard(number: string): string {
  return `•••• ${number.slice(-4)}`;
}
