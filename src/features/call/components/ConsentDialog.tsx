import { ConfirmDialog } from '@/shared/components';
import { noop } from '@/shared/utils/noop';
import { PRE_CALL_CONSENT } from '../consentText';

interface ConsentDialogProps {
  visible: boolean;
  title?: string;
  /** Consent copy shown as is: `PRE_CALL_CONSENT.body` before queueing, `consent_prompt.textBody` during a call. */
  text: string;
  onAccept: () => void;
  onDecline: () => void;
  /** Android back. Without it the dialog cannot be dismissed and the caller must answer. */
  onDismiss?: () => void;
}

/** Recording-consent dialog. Without `onDismiss` the Android back button does nothing and the caller must answer. */
export default function ConsentDialog({ visible, title = PRE_CALL_CONSENT.title, text, onAccept, onDecline, onDismiss }: ConsentDialogProps) {
  return (
    <ConfirmDialog
      visible={visible}
      title={title}
      message={text}
      confirmLabel="Setuju"
      cancelLabel="Tolak"
      density="compact"
      onConfirm={onAccept}
      onCancel={onDecline}
      onRequestClose={onDismiss ?? noop}
    />
  );
}
