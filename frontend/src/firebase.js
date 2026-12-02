// ============================================================================
// Firebase Configuration - EcoSort AI
// ============================================================================
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const rawApiKey = import.meta.env.VITE_FIREBASE_API_KEY || "";

// Kiểm tra xem dự án đã được cấu hình Firebase API Key thực hay chưa
export const isFirebaseConfigured = Boolean(
  rawApiKey &&
    rawApiKey !== "AIzaSyDummyKeyPlaceholder" &&
    !rawApiKey.includes("YOUR_") &&
    rawApiKey.startsWith("AIza") &&
    rawApiKey.length > 25
);

const firebaseConfig = {
  apiKey: rawApiKey || "AIzaSyDummyKeyPlaceholder",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "ecosort-ai.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "ecosort-ai",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "ecosort-ai.appspot.com",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "1234567890",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:1234567890:web:abcdef123456",
};

// Khởi tạo Firebase App
const app = initializeApp(firebaseConfig);

// Khởi tạo các services
export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;
