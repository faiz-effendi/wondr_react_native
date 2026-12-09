import InCallManager from 'react-native-incall-manager';

/** Puts the OS audio session in call mode (earpiece by default, proximity handling). */
export function startCallAudio(): void {
  InCallManager.start({ media: 'audio' });
}

export function setSpeaker(on: boolean): void {
  InCallManager.setForceSpeakerphoneOn(on);
}

export function stopCallAudio(): void {
  InCallManager.stop();
}
