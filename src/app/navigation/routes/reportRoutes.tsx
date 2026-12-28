import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { customerAuth } from '@/features/auth';
import { ReportHistoryScreen, ReportLookupScreen } from '@/features/report';
import { useNavigationSession } from '../NavigationSession';
import SessionOnly from '../SessionOnly';
import { returnToSupport } from '../navigationRef';
import type { RootStackParamList } from '../routes';

// `key`: a notification can open another report while the screen is already there. It then starts again with that report.
export function ReportLookupRoute({ route }: NativeStackScreenProps<RootStackParamList, 'reportLookup'>) {
  const ticketNumber = route.params?.ticketNumber;
  return <ReportLookupScreen key={ticketNumber} initialTicketNumber={ticketNumber} onBack={returnToSupport} />;
}

export function ReportHistoryRoute({ route }: NativeStackScreenProps<RootStackParamList, 'reportHistory'>) {
  const ticketNumber = route.params?.ticketNumber;
  const { requestReportSignIn } = useNavigationSession();
  return (
    <SessionOnly onSignedOut={requestReportSignIn}>
      <ReportHistoryScreen
        key={ticketNumber}
        initialTicketNumber={ticketNumber}
        getAccessToken={customerAuth.getAccessToken}
        onBack={returnToSupport}
        onSessionExpired={requestReportSignIn}
      />
    </SessionOnly>
  );
}
