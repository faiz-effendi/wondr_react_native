import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/features/auth';
import { useCall } from '@/features/call';
import type { CallOrigin } from '@/features/call';
import { reportKeys } from '@/features/report';
import { clearNotifications, onNotificationTap, showNotification } from '@/lib/device/notifications';
import useLatestRef from '@/shared/hooks/useLatestRef';
import { useNavigationSession } from './NavigationSession';
import { currentRoute, openReport } from './navigationRef';

type ReportNotification = { ticketNumber: string; origin: CallOrigin };

/** A tap brings back what any version of the app put in the notification, so nothing is certain about it. */
function readReport({ ticketNumber, origin }: Record<string, unknown>): ReportNotification | null {
  if (typeof ticketNumber !== 'string' || (origin !== 'customer' && origin !== 'guest')) return null;
  return { ticketNumber, origin };
}

const isSignedIn = () => useAuthStore.getState().getAuth().signedIn;

/** Shows a notification for every report the agent creates, and opens the report when it is tapped. */
export default function TicketNotifier() {
  const { state, onTicket, reset } = useCall();
  const { requestReportSignIn } = useNavigationSession();
  const queryClient = useQueryClient();

  useEffect(() => onTicket(({ ticketNumber }, origin) => {
    if (origin === 'customer') {
      // The report belongs to a session that has ended: the next customer must not see it.
      if (!isSignedIn()) return;
      void queryClient.invalidateQueries({ queryKey: reportKeys.all });
    }
    // The call screen shows the number itself.
    if (AppState.currentState === 'active' && currentRoute() === 'call') return;

    const data: ReportNotification = { ticketNumber, origin };
    // Without the subject: the lock screen shows a notification to everyone.
    showNotification({
      id: ticketNumber,
      title: 'Laporan kamu sudah dibuat',
      body: `${ticketNumber}. Ketuk untuk cek.`,
      data,
    }).catch(() => undefined);
  }), [onTicket, queryClient]);

  const open = useLatestRef(({ ticketNumber, origin }: ReportNotification) => {
    // The tap already brings back the call screen, which shows the number.
    if (state.phase === 'starting' || state.phase === 'active') return;
    if (origin === 'customer' && !isSignedIn()) {
      requestReportSignIn();
      return;
    }
    reset({ keepCustomerTickets: true });
    openReport(origin === 'customer' ? 'reportHistory' : 'reportLookup', ticketNumber);
  });

  useEffect(() => onNotificationTap(data => {
    const report = readReport(data);
    if (report) open.current(report);
  }), [open]);

  const endSession = useLatestRef(() => {
    // Closes the socket that still waits for a report of this customer. A call that is on the screen goes on.
    if (state.phase === 'idle') reset();
  });

  // Whoever signs in next must not get the reports of someone else, nor find them in the notification panel.
  useEffect(() => useAuthStore.subscribe((auth, previous) => {
    if (auth.signedIn === previous.signedIn) return;
    clearNotifications().catch(() => undefined);
    if (!auth.signedIn) endSession.current();
  }), [endSession]);

  return null;
}
