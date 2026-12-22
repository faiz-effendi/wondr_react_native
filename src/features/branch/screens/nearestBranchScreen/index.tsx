import { useQuery } from '@tanstack/react-query';
import { ErrorState, LoadingState, ScreenTemplate } from '@/shared/components';
import { branchListOptions } from '../../branchQueries';
import BranchExplorer from '../../components/BranchExplorer';

interface NearestBranchScreenProps {
  onBack: () => void;
}

/** Map of the BNI branches with a search card (FigCraft 03h). */
export default function NearestBranchScreen({ onBack }: NearestBranchScreenProps) {
  const { data: branches, isError, refetch } = useQuery(branchListOptions());

  return (
    <ScreenTemplate title="ATM & cabang terdekat" onBack={onBack} body="none">
      {branches ? <BranchExplorer branches={branches} onBack={onBack} /> : null}
      {!branches && !isError ? <LoadingState label="Memuat kantor cabang…" /> : null}
      {!branches && isError ? <ErrorState message="Kantor cabang belum bisa dimuat." onRetry={() => void refetch()} /> : null}
    </ScreenTemplate>
  );
}
