import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  Unsubscribe
} from "firebase/firestore";
import { db } from "./firebase";

let globalUnsubscribe: Unsubscribe | null = null;

export interface GameInvite {
  id: string;
  fromId: string;
  fromName: string;
  targetUid: string;
  status: 'pending' | 'accepted' | 'rejected';
  timestamp: number;
  type?: string;
}

export function startSocialListener(
  uid: string,
  onUpdate: (invites: GameInvite[]) => void
) {
  stopSocialListener();

  if (!uid) {
    console.warn("[SocialListener] UID inválido");
    return;
  }

  console.log(`[SocialListener] Monitorando para: ${uid}`);

  const q = query(
    collection(db, "social_notifications"),
    where("targetUid", "==", uid),
    where("status", "==", "pending"),
    orderBy("timestamp", "desc")
  );

  try {
    globalUnsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const invites: GameInvite[] = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        } as GameInvite));

        console.log("GAME:", invites); // debug

        onUpdate(invites);
      },
      (error) => {
        console.error("[SocialListener] Erro:", error);
      }
    );
  } catch (err) {
    console.error("[SocialListener] Falha:", err);
  }
}

export function stopSocialListener() {
  if (globalUnsubscribe) {
    globalUnsubscribe();
    globalUnsubscribe = null;
  }
}
