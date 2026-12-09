import type { CardIntent } from '@/shared/types';

/** Flow running inside the Card Settings bottom sheet. */
export type CardFlow = CardIntent | 'unblock';
export type SheetStep = 'form' | 'verify' | 'processing' | 'success';
export type PinStage = 'new' | 'confirm';
