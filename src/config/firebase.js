// src/config/firebase.js
// Single place where Firebase is configured. Nothing else in the app
// should call initializeApp().

import { initializeApp, getApp, getApps } from 'firebase/app';
import * as FirebaseAuth from 'firebase/auth';
import { getFirestore, initializeFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

// NOTE: Expo only inlines EXPO_PUBLIC_* variables when they are written
// out in full like this (no destructuring, no dynamic keys).
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

// Fail early with a readable message if .env is incomplete.
const missing = Object.entries(firebaseConfig)
  .filter(([, value]) => !value)
  .map(([key]) => key);
if (missing.length > 0) {
  throw new Error(
    `Missing Firebase config values: ${missing.join(', ')}. ` +
      'Check your .env file, then restart with: npx expo start -c'
  );
}

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Auth with persistence, so users stay logged in after the app restarts.
// Newer Firebase versions provide reactNativeLocalPersistence; older ones
// need getReactNativePersistence(AsyncStorage). Use whichever exists.
function createAuth() {
  const persistence =
    FirebaseAuth.reactNativeLocalPersistence ??
    FirebaseAuth.getReactNativePersistence(AsyncStorage);
  try {
    return FirebaseAuth.initializeAuth(app, { persistence });
  } catch (error) {
    // Happens on fast refresh, when auth was already initialized.
    if (error.code === 'auth/already-initialized') {
      return FirebaseAuth.getAuth(app);
    }
    throw error;
  }
}

// Firestore. Auto-detecting long polling helps on networks (like campus
// Wi-Fi) that interfere with Firestore's default connection.
function createFirestore() {
  try {
    return initializeFirestore(app, { experimentalAutoDetectLongPolling: true });
  } catch (error) {
    return getFirestore(app);
  }
}

export const auth = createAuth();
export const db = createFirestore();
export default app;