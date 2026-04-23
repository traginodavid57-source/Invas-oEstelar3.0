import { addDoc, collection } from "firebase/firestore";
import { db, auth } from "./firebase";

export async function sendFriendRequest(targetUid: string, targetName: string) {
  const user = auth.currentUser;
  if (!user) { console.warn("Usuário não logado"); return; }
  if (user.uid === targetUid) { console.warn("Não pode adicionar a si mesmo"); return; }
  await addDoc(collection(db, "friend_requests"), {
    fromId: user.uid,
    fromName: user.displayName || "Jogador",
    receiverId: targetUid,
    status: "pending",
    timestamp: Date.now()
  });
  console.log("Pedido de amizade enviado");
}

export async function sendGameInvite(targetUid: string, targetName: string, sessionId?: string, mode?: string) {
  const user = auth.currentUser;
  if (!user) { console.warn("Usuário não logado"); return; }
  if (user.uid === targetUid) { console.warn("Não pode desafiar a si mesmo"); return; }
  
  await addDoc(collection(db, "social_notifications"), {
    fromId: user.uid,
    fromName: user.displayName || "Piloto",
    targetUid: targetUid,
    status: "pending",
    timestamp: Date.now(),
    type: "challenge",
    sessionId: sessionId || null,
    mode: mode || null
  });
  console.log("Convite de jogo enviado");
}
