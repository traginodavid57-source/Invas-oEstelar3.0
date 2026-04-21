import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot
} from "firebase/firestore";
import { db } from "./firebase";

let unsubscribeFriend: any = null;

export function startFriendListener(uid: string, callback: Function) {
  if (!uid) return;

  if (unsubscribeFriend) unsubscribeFriend();

  const q = query(
    collection(db, "friend_requests"),
    where("receiverId", "==", uid),
    where("status", "==", "pending"),
    orderBy("timestamp", "desc")
  );

  unsubscribeFriend = onSnapshot(q, (snapshot) => {
    const data: any[] = [];

    snapshot.forEach(doc => {
      data.push({
        id: doc.id,
        type: "friend_request", // 👈 GARANTE QUE É AMIZADE
        ...doc.data()
      });
    });

    console.log("FRIEND:", data);

    callback(data);
  });
}

export function stopFriendListener() {
  if (unsubscribeFriend) {
    unsubscribeFriend();
    unsubscribeFriend = null;
  }
}
