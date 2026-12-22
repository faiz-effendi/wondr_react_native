import { customerAuth } from '@/features/auth';
import { ReportHistoryScreen, ReportLookupScreen } from '@/features/report';
import { useNavigationSession } from '../NavigationSession';
import SessionOnly from '../SessionOnly';
import { returnToSupport } from '../navigationRef';

export function ReportLookupRoute() {
  return <ReportLookupScreen onBack={returnToSupport} />;
}

export function ReportHistoryRoute() {
  const { requestReportSignIn } = useNavigationSession();
  return (
    <SessionOnly onSignedOut={requestReportSignIn}>
      <ReportHistoryScreen
        getAccessToken={customerAuth.getAccessToken}
        onBack={returnToSupport}
        onSessionExpired={requestReportSignIn}
      />
    </SessionOnly>
  );
}
