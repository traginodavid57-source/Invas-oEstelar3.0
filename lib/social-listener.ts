"use client";

import { 
  collection, 
  query, 
  where, 
  orderBy, 
  onSnapshot, 
  Unsubscribe 
} from "firebase/firestore";
import { db } from "./firebase";

/** 
 * Refractored Social Listener (v3.5+)
 * Ensures reliable real-time updates for game invitations.
 */

let globalUnsubscribe: Unsubscribe | null = null;

export interface GameInvite {
  id: string;
  from: string;
  fromName: string;
  to: string;
  status: 'pendente' | 'aceito' | 'recusado';
  createdAt: any;
  sessionId?: string;
  mode?: string;
}

/**
 * Starts the real-time social listener for a specific user.
 * Prevents multiple listeners by unsubscribing the previous one.
 */
export function startSocialListener(
  uid: string, 
  onUpdate: (invites: GameInvite[]) => void
) {
  // 1. Cleanup existing listener to avoid memory leaks/duplicate UI alerts
  stopSocialListener();

  if (!uid) {
    console.warn("[SocialListener] Tentativa de iniciar sem UID.");
    return;
  }

  console.log(`[SocialListener] Monitorando 'convites' para: ${uid}`);

  // 2. Configure Query (Composite index requirement: to, status, createdAt)
  const q = query(
  collection(db, "social_notifications"),
  where("targetUid", "==", uid),
  where("status", "==", "pending"),
  orderBy("timestamp", "desc")
);

  // 3. Setup Listener
  try {
    globalUnsubscribe = onSnapshot(
      q, 
      (snapshot) => {
        const invites: GameInvite[] = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        } as GameInvite));
        
        onUpdate(invites);
      },
      (error) => {
        console.error("[SocialListener] Erro no snapshot:", error);
        // Note: Missing index error will be caught here during first run
      }
    );
  } catch (err) {
    console.error("[SocialListener] Falha ao configurar listener:", err);
  }
}

/**
 * Stops the global social listener.
 */
export function stopSocialListener() {
  if (globalUnsubscribe) {
    console.log("[SocialListener] Listener desativado.");
    globalUnsubscribe();
    globalUnsubscribe = null;
  }
}
