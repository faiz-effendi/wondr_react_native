import { registerRootComponent } from 'expo';
import { registerGlobals } from 'react-native-webrtc';
import WebRtcLogger from 'react-native-webrtc/src/Logger';
import App from './src/app/App';

// mediasoup-client needs the WebRTC globals (RTCPeerConnection, navigator.mediaDevices) before any Device is created.
registerGlobals();

// The library turns on all its logs when it is imported. Keep only the ones that report a problem.
WebRtcLogger.enable('rn-webrtc:*:WARN,rn-webrtc:*:ERROR');

registerRootComponent(App);
