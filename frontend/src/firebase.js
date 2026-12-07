// ============================================================================
// Firebase Configuration - EcoSort AI
// ============================================================================
import { initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";

const useEmulators = import.meta.env.DEV && import.meta.env.VITE_USE_FIREBASE_EMULATORS === "1";
const firebaseConfig = useEmulators ? {
  apiKey: "fake-api-key",
  projectId: "demo-ecosort-history",
} : {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyAgFndURiR51uhOUJ1698avbC5i4o4Mc1s",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "waste-detection-1868e.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "waste-detection-1868e",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "waste-detection-1868e.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "434696191414",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:434696191414:web:3f35acd1c5a601482d5517",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-0JHFDHZCE7",
};

// Kiểm tra xem dự án đã được cấu hình Firebase API Key thực hay chưa
export const isFirebaseConfigured = useEmulators || Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.apiKey !== "AIzaSyDummyKeyPlaceholder" &&
    !firebaseConfig.apiKey.includes("YOUR_") &&
    firebaseConfig.apiKey.startsWith("AIza") &&
    firebaseConfig.apiKey.length > 25
);

// Khởi tạo Firebase App
const app = initializeApp(firebaseConfig);

// Khởi tạo các services
export const auth = getAuth(app);
export const db = getFirestore(app);

if (useEmulators) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099");
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
}

export default app;
