import { addDoc, collection } from "firebase/firestore";
import { db, auth } from "./firebase";

// 👤 Enviar pedido de amizade
export async function sendFriendRequest(targetUid: string, targetName: string) {
  const user = auth.currentUser;
  if (!user) return;

  await addDoc(collection(db, "friend_requests"), {
    fromId: user.uid,
    fromName: user.displayName || "Jogador",
    receiverId: targetUid,
    status: "pending",
    timestamp: Date.now()
  });
}

// 🎮 Enviar convite de jogo
export async function sendGameInvite(targetUid: string, targetName: string) {
  const user = auth.currentUser;
  if (!user) return;

  await addDoc(collection(db, "social_notifications"), {
    fromId: user.uid,
    fromName: user.displayName || "Jogador",
    targetUid: targetUid,
    status: "pending",
    timestamp: Date.now(),
    type: "challenge"
  });
}
