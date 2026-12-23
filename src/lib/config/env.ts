// Hosted wondr Care backend (REST + Socket.IO signaling share this origin).
export const API_BASE_URL = 'https://wondr-api.azzban.my.id';

// Hosted Wondr Core Simulator for training accounts.
export const WONDR_AUTH_BASE_URL = 'https://wondr-core.azzban.my.id';

/** Firestore project, from `.env`. Not a secret: `firestore.rules` decides what the app may do. */
export const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};
