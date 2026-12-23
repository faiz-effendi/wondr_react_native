import type { ReactNode } from 'react';
import { createContext, useContext, useMemo, useState, useSyncExternalStore } from 'react';
import { CallController } from './services/callController';
import type { CallState } from './types';

const CallContext = createContext<CallController | null>(null);

interface CallProviderProps {
  children: ReactNode;
}
  
export function CallProvider({ children }: CallProviderProps) {
  const [controller] = useState(() => new CallController());
  return <CallContext.Provider value={controller}>{children}</CallContext.Provider>;
}

export interface UseCallResult {
  state: CallState;
  startGuestCall: CallController['startGuestCall'];
  startCustomerCall: CallController['startCustomerCall'];
  cancel: CallController['cancel'];
  hangUp: CallController['hangUp'];
  setMuted: CallController['setMuted'];
  toggleSpeaker: CallController['toggleSpeaker'];
  answerConsent: CallController['answerConsent'];
  reset: CallController['reset'];
  onGuestTicket: CallController['onGuestTicket'];
}

export function useCall(): UseCallResult {
  const controller = useContext(CallContext);
  if (!controller) throw new Error('useCall must be used inside <CallProvider>');
  const state = useSyncExternalStore(controller.subscribe, controller.getSnapshot);

  return useMemo(() => ({
    state,
    startGuestCall: controller.startGuestCall,
    startCustomerCall: controller.startCustomerCall,
    cancel: controller.cancel,
    hangUp: controller.hangUp,
    setMuted: controller.setMuted,
    toggleSpeaker: controller.toggleSpeaker,
    answerConsent: controller.answerConsent,
    reset: controller.reset,
    onGuestTicket: controller.onGuestTicket,
  }), [controller, state]);
}
