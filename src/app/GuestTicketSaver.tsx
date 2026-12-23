import { useMutation } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useCall } from '@/features/call';
import { saveTicketOptions } from '@/features/report';

/**
 * Saves every report number a guest gets from a call for "Cek laporan". It sits next to the navigator, not in the call
 * screen, because a number can still arrive after that screen has closed.
 */
export default function GuestTicketSaver() {
  const { onGuestTicket } = useCall();
  const { mutate } = useMutation(saveTicketOptions());

  // The event has no status; the server creates every report as CREATED.
  useEffect(
    () => onGuestTicket(({ ticketNumber }) => mutate({ ticketNumber, status: 'CREATED' })),
    [mutate, onGuestTicket],
  );

  return null;
}
