import { Linking } from 'react-native';
import { ConfirmDialog } from '@/shared/components';

interface MicPermissionDialogProps {
  /** Why the call cannot start. Null hides the card. */
  status: 'denied' | 'blocked' | null;
  /** Shows the Android dialog again. */
  onAskAgain: () => void;
  onClose: () => void;
}

/** Shown when a call cannot start without the microphone: asks again, or opens the settings when Android no longer asks. */
export default function MicPermissionDialog({ status, onAskAgain, onClose }: MicPermissionDialogProps) {
  const blocked = status === 'blocked';

  function openSettings() {
    onClose();
    void Linking.openSettings().catch(() => undefined);
  }

  return (
    <ConfirmDialog
      visible={status !== null}
      title="Mikrofon belum diizinkan"
      message={blocked
        ? 'CS tidak bisa mendengar suaramu tanpa mikrofon. Buka Pengaturan, pilih Izin, lalu izinkan Mikrofon.'
        : 'CS tidak bisa mendengar suaramu tanpa mikrofon. Izinkan dulu untuk menelepon.'}
      confirmLabel={blocked ? 'Buka Pengaturan' : 'Izinkan'}
      density="compact"
      onConfirm={blocked ? openSettings : onAskAgain}
      onCancel={onClose}
    />
  );
}
