import { collection, query, where, orderBy, onSnapshot } from "firebase/firestore";
import { db, auth } from "./firebase";
import { assertAuth } from "./firestore-debug";

let unsubscribeFriend: (() => void) | null = null;

export function startFriendListener(uid: string, callback: (data: any[]) => void) {
  if (unsubscribeFriend) unsubscribeFriend();

  if (!assertAuth("FriendListener")) return;

  if (!uid) {
    console.warn("[FriendListener] UID vazio");
    return;
  }

  console.log("[FriendListener] Iniciando para UID:", uid);
  const q = query(collection(db, "friend_requests"), where("receiverId", "==", uid), where("status", "==", "pending"), orderBy("timestamp", "desc"));
  
  unsubscribeFriend = onSnapshot(q, (snapshot) => {
    if (!auth.currentUser || auth.currentUser.uid !== uid) {
      stopFriendListener();
      return;
    }
    const data: any[] = [];
    snapshot.forEach(doc => {
      data.push({ id: doc.id, type: "friend_request", ...doc.data() });
    });
    callback(data);
  }, (err) => {
    console.error("[FriendListener] Erro de Snapshot:", err);
    stopFriendListener();
  });
}

export function stopFriendListener() {
  if (unsubscribeFriend) {
    unsubscribeFriend();
    unsubscribeFriend = null;
  }
}
