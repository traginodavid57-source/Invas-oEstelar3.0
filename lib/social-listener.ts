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

  if (!uid) return;

  const q = query(
    collection(db, "social_notifications"),
    where("targetUid", "==", uid),
    where("status", "==", "pending"),
    orderBy("timestamp", "desc")
  );

  globalUnsubscribe = onSnapshot(q, (snapshot) => {
    const invites: GameInvite[] = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as GameInvite));

    console.log("GAME:", invites);
    onUpdate(invites);
  });
}

export function stopSocialListener() {
  if (globalUnsubscribe) {
    globalUnsubscribe();
    globalUnsubscribe = null;
  }
}
