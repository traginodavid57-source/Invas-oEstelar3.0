import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
    apiKey: "AIzaSyDx9M6gkmCMg6HLlbDsUD0gJaSPJuSdeIQ",
    authDomain: "invasao-estelar-placar.firebaseapp.com",
    projectId: "invasao-estelar-placar",
    storageBucket: "invasao-estelar-placar.firebasestorage.app",
    messagingSenderId: "45122351933",
    appId: "1:45122351933:web:3e735da05d8844b6c84b54"
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app);
const auth = getAuth(app);

// Connectivity diagnostic for Firestore
import { doc, getDocFromServer } from 'firebase/firestore';
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    console.log("Firestore connection successful.");
  } catch (error) {
    console.error("Firestore connectivity diagnostic failed:", error);
    if (error instanceof Error && (error.message.includes('unavailable') || error.message.includes('offline'))) {
      console.error("Critical: Cloud Firestore backend is unreachable. Verify your projectId and ensure the database is enabled.");
    }
  }
}
if (typeof window !== 'undefined') {
  testConnection();
}

export { app, db, auth };
