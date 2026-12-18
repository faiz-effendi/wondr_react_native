/**
 * Recording-consent copy shown before queueing (FigCraft R03). The answer is sent automatically once the call is
 * answered; the server records it against its active CONSENT_TEXT version, so register this copy there to keep the
 * record equal to what the caller saw.
 */
export const PRE_CALL_CONSENT = {
  title: 'Boleh kami rekam panggilan ini?',
  body: 'Rekaman membantu kami menjaga kualitas dan keamanan layanan.',
} as const;
