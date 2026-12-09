import { registerRootComponent } from 'expo';
import { registerGlobals } from 'react-native-webrtc';
import App from './src/app/App';

// mediasoup-client needs the WebRTC globals (RTCPeerConnection, navigator.mediaDevices) before any Device is created.
registerGlobals();

registerRootComponent(App);
