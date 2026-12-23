/**
 * Copy of the card shown before queueing (FigCraft R03, with location added). Continuing gives the recording consent,
 * which is sent automatically once the call is answered; the server records it against its active CONSENT_TEXT version,
 * so register this copy there to keep the record equal to what the caller saw.
 */
export const PRE_CALL_CONSENT = {
  title: 'Rekam panggilan dan akses lokasi',
  body: 'Dengan melanjutkan, kamu menyetujui rekaman dan akses lokasi selama panggilan berlangsung.',
} as const;
