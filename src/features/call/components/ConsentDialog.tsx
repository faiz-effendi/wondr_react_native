import { ConfirmDialog } from '@/shared/components';
import { noop } from '@/shared/utils/noop';

interface ConsentDialogProps {
  visible: boolean;
  /** The server's consent copy (`consent_prompt.textBody`), shown as is. */
  text: string;
  onAccept: () => void;
  onDecline: () => void;
}

/** Recording-consent dialog during a call. The Android back button does nothing: the caller must answer. */
export default function ConsentDialog({ visible, text, onAccept, onDecline }: ConsentDialogProps) {
  return (
    <ConfirmDialog
      visible={visible}
      title="Boleh kami rekam panggilan ini?"
      message={text}
      confirmLabel="Setuju"
      cancelLabel="Tolak"
      density="compact"
      onConfirm={onAccept}
      onCancel={onDecline}
      onRequestClose={noop}
    />
  );
}
