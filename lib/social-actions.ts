import { addDoc, collection, getDocs, query, where, deleteDoc, doc, setDoc } from "firebase/firestore";
import { db, auth } from "./firebase";
import { assertAuth } from "./firestore-debug";

export async function saveRecoveryEmail(username: string, email: string, uid: string) {
  const cleanUsername = username?.toLowerCase().trim();

  if (!cleanUsername || !email || !uid) {
    console.error("Dados inválidos para recoveryEmails");
    return;
  }

  try {
    console.log("Salvando recovery email:", cleanUsername, email);
    await setDoc(
      doc(db, "recoveryEmails", cleanUsername),
      {
        email: email,
        uid: uid,
        updatedAt: Date.now()
      },
      { merge: true }
    );

    console.log("Recovery email salvo com sucesso");
  } catch (error) {
    console.error("Erro ao salvar recoveryEmail:", error);
  }
}

export async function sendFriendRequest(targetUid: string, targetName: string) {
  const user = auth.currentUser;
  if (!assertAuth("sendFriendRequest")) return;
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
  if (!assertAuth("sendGameInvite")) return;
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

export async function removeFriend(uid1: string, uid2: string) {
  if (!assertAuth("removeFriend")) return;
  try {
    console.log(`Buscando amizade entre ${uid1} e ${uid2}...`);
    const q = query(collection(db, "friends"), where("users", "array-contains", uid1));
    const snapshot = await getDocs(q);
    let deleted = false;
    
    // Usando for...of para lidar com async/await corretamente dentro do loop
    for (const document of snapshot.docs) {
      const data = document.data();
      if (data.users && data.users.includes(uid2)) {
        await deleteDoc(doc(db, "friends", document.id));
        console.log(`✅ Amizade desfeita! Documento ${document.id} deletado.`);
        deleted = true;
      }
    }
    if (!deleted) console.warn("❌ Nenhuma amizade encontrada no banco para esses dois IDs.");
  } catch (error) {
    console.error("Erro fatal ao remover amigo:", error);
  }
}
