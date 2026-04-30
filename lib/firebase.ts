import { initializeApp, getApps, getApp } from 'firebase/app';
import { initializeFirestore, getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
    apiKey: "AIzaSyDx9M6gkmCMg6HLlbDsUD0gJaSPJuSdeIQ",
    authDomain: "invasao-estelar-placar.firebaseapp.com",
    projectId: "invasao-estelar-placar",
    storageBucket: "invasao-estelar-placar.firebasestorage.app",
    messagingSenderId: "45122351933",
    appId: "1:45122351933:web:3e735da05d8844b6c84b54"
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Use initializeFirestore with long polling for maximum reliability in preview
const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
});

const auth = getAuth(app);

// Connectivity diagnostic for Firestore
import { doc, getDocFromServer } from 'firebase/firestore';
export async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    console.log("Firestore connection successful.");
  } catch (error) {
    console.warn("Firestore connectivity diagnostic failed (Expected if not allowed):", error);
  }
}

export { app, db, auth };
