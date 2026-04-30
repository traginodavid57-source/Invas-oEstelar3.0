import * as admin from 'firebase-admin';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Robustly initializes Firebase Admin SDK.
 * Priority:
 * 1. FIREBASE_SERVICE_ACCOUNT_KEY Environment Variable
 * 2. Static import or fs lookup of lib/keys/serviceAccountKey.json
 */
const initializeFirebaseAdmin = () => {
  if (admin.apps.length > 0) {
    return admin;
  }

  let serviceAccount: any = null;

  // 1. Try Environment Variable (Priority)
  const envKey = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  if (envKey) {
    try {
      // Handle cases where the env var might be double-quoted
      const cleanedEnvKey = envKey.startsWith('"') && envKey.endsWith('"') 
        ? envKey.slice(1, -1) 
        : envKey;
      serviceAccount = JSON.parse(cleanedEnvKey);
      console.log('[FIREBASE ADMIN] Found credentials in FIREBASE_SERVICE_ACCOUNT_KEY');
    } catch (e) {
      console.error('[FIREBASE ADMIN] Error parsing FIREBASE_SERVICE_ACCOUNT_KEY:', e);
    }
  }

  // 2. Try Local File if env variable didn't work
  if (!serviceAccount || !serviceAccount.project_id) {
    try {
      const keyPath = path.join(process.cwd(), 'lib', 'keys', 'serviceAccountKey.json');
      if (fs.existsSync(keyPath)) {
        const fileContent = fs.readFileSync(keyPath, 'utf8');
        const fileData = JSON.parse(fileContent);
        if (fileData.project_id) {
          serviceAccount = fileData;
          console.log('[FIREBASE ADMIN] Found credentials in lib/keys/serviceAccountKey.json');
        }
      }
    } catch (e) {
      console.warn('[FIREBASE ADMIN] Could not read local serviceAccountKey.json:', e);
    }
  }

  // 3. Final Validation
  if (!serviceAccount || !serviceAccount.project_id) {
    console.warn('[FIREBASE ADMIN] WARNING: No valid service account credentials found. Admin features will fail.');
    return admin;
  }

  try {
    // Correctly handle newlines in private_key
    if (serviceAccount.private_key) {
      serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, '\n');
    }

    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      });
      console.log('[FIREBASE ADMIN] Initialized successfully for project:', serviceAccount.project_id);
    }
  } catch (error) {
    console.error('[FIREBASE ADMIN] Critical initialization error:', error);
  }
  
  return admin;
};

export const getAdminAuth = () => {
  const initializedAdmin = initializeFirebaseAdmin();
  if (!initializedAdmin.apps.length) {
    throw new Error('Firebase Admin Auth requested but not initialized (missing credentials?)');
  }
  return initializedAdmin.auth();
};

export const getAdminDb = () => {
  const initializedAdmin = initializeFirebaseAdmin();
  if (!initializedAdmin.apps.length) {
    throw new Error('Firebase Admin Firestore requested but not initialized (missing credentials?)');
  }
  return initializedAdmin.firestore();
};
