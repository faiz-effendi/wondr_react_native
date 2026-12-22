import { useState } from 'react';
import { ScreenTemplate } from '@/shared/components';
import useAndroidBack from '@/shared/hooks/useAndroidBack';
import { branches } from '../../branches';
import BranchMap from '../../components/BranchMap';
import type { MapView } from '../../components/BranchMap';

interface NearestBranchScreenProps {
  onBack: () => void;
}

/** Map of the BNI branches (FigCraft 03h). */
export default function NearestBranchScreen({ onBack }: NearestBranchScreenProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [view, setView] = useState<MapView>({ points: branches, bottom: 0 });

  function select(id: string) {
    setSelectedId(id);
    setView({ points: branches.filter(branch => branch.id === id), bottom: 0 });
  }

  function goBack() {
    if (selectedId === null) onBack();
    else setSelectedId(null);
  }

  useAndroidBack(goBack);

  return (
    <ScreenTemplate title="ATM & cabang terdekat" onBack={onBack} body="none">
      <BranchMap
        branches={branches}
        selectedId={selectedId}
        view={view}
        onPinPress={select}
        onMapPress={() => setSelectedId(null)}
      />
    </ScreenTemplate>
  );
}
