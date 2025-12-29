import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getDatabase } from "firebase/database";
import { getStorage } from "firebase/storage";

const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
const databaseURL = import.meta.env.VITE_FIREBASE_DATABASE_URL || 
  (projectId ? `https://${projectId}-default-rtdb.firebaseio.com` : undefined);

const hasValidConfig = !!(projectId && apiKey);

const firebaseConfig = {
  apiKey: apiKey || "placeholder",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "placeholder.firebaseapp.com",
  projectId: projectId || "placeholder",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "placeholder",
  databaseURL: databaseURL
};

if (hasValidConfig) {
  console.log("[FIREBASE] Initializing with project:", projectId);
  console.log("[FIREBASE] Database URL:", databaseURL || "NOT SET");
} else {
  console.log("[FIREBASE] Not configured - using localStorage only");
}

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const rtdb = getDatabase(app);
export const storage = getStorage(app);

let firebaseAuthFailed = localStorage.getItem("firebase_auth_failed") === "true";

export function markFirebaseAuthFailed(): void {
  firebaseAuthFailed = true;
  localStorage.setItem("firebase_auth_failed", "true");
  console.log("[FIREBASE] Auth marked as failed - using localStorage mode");
}

export function isFirebaseConfigured(): boolean {
  return hasValidConfig && !firebaseAuthFailed;
}
