import { NearestBranchScreen } from '@/features/branch';
import { useNavigationSession } from '../NavigationSession';
import SessionOnly from '../SessionOnly';
import { backFrom } from '../navigationRef';

export function NearestBranchRoute() {
  const { resetToWelcome } = useNavigationSession();
  return (
    <SessionOnly onSignedOut={resetToWelcome}>
      <NearestBranchScreen onBack={() => backFrom('nearestBranch')} />
    </SessionOnly>
  );
}
