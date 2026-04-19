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

export { app, db, auth };
