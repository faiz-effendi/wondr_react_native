import {
  collection, deleteDoc, doc, getDocs, limit, orderBy, query, serverTimestamp, setDoc,
} from 'firebase/firestore/lite';
import { getDeviceId } from '@/lib/device/deviceId';
import { getDb } from '@/lib/firebase/firestore';
import { isReportStatus } from './api';
import type { ReportSummary } from './api';

/** The newest numbers only. firestore.rules allows at most 10. */
const MAX_TICKETS = 5;

/** A report number this device got from a call or checked, with the status it had then. */
export type SavedTicket = Pick<ReportSummary, 'ticketNumber' | 'status'>;

/** The device ID gives access to the list: never log it or show it. */
const savedTickets = async () => collection(getDb(), 'guest_ticket_history', await getDeviceId(), 'tickets');

/** Last saved or checked first (`checked_at` is set by both). Documents with another shape are left out. */
export async function listSavedTickets(): Promise<SavedTicket[]> {
  const { docs } = await getDocs(query(await savedTickets(), orderBy('checked_at', 'desc'), limit(MAX_TICKETS)));
  return docs.flatMap(document => {
    const { ticket_number: ticketNumber, status } = document.data();
    return typeof ticketNumber === 'string' && isReportStatus(status) ? [{ ticketNumber, status }] : [];
  });
}

/** Adds the number, or updates its status when it is already there. */
export async function saveTicket({ ticketNumber, status }: SavedTicket): Promise<void> {
  await setDoc(doc(await savedTickets(), ticketNumber), {
    ticket_number: ticketNumber,
    status,
    checked_at: serverTimestamp(),
  });
}

/** Removes the number from the list. The report itself stays at the bank. */
export async function deleteSavedTicket(ticketNumber: string): Promise<void> {
  await deleteDoc(doc(await savedTickets(), ticketNumber));
}
