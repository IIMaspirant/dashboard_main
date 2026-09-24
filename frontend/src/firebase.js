import { initializeApp } from 'firebase/app';
import { getAuth, setPersistence, browserSessionPersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyBMFAANnCu22yRGJBwnm1HcbT9Eb0B-rRs",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "iimaspirant.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "iimaspirant",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "iimaspirant.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "298503202066",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:298503202066:web:335f6f3df6f4c4c5d3bfcb",
};

// Initialize Firebase App
const app = initializeApp(firebaseConfig);

// Export Firebase services
export const auth = getAuth(app);
try {
  setPersistence(auth, browserSessionPersistence);
} catch (e) {
  console.warn("Could not set session persistence on init:", e);
}
export const db = getFirestore(app);
export const storage = getStorage(app);
export default app;
