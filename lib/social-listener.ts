import { collection, query, where, orderBy, onSnapshot, Unsubscribe } from "firebase/firestore";
import { db, auth } from "./firebase";
import { assertAuth } from "./firestore-debug";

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

export function startSocialListener(uid: string, onUpdate: (invites: GameInvite[]) => void) {
  stopSocialListener();
  
  if (!assertAuth("SocialListener")) return;

  if (!uid) {
    console.warn("[SocialListener] Tentativa de iniciar sem UID");
    return;
  }
  
  if (!auth.currentUser) {
    console.warn("[SocialListener] Firebase Auth ainda não disponível para UID:", uid);
    return;
  }

  console.log("[SocialListener] Iniciando para UID:", uid);
  const q = query(collection(db, "social_notifications"), where("targetUid", "==", uid), where("status", "==", "pending"), orderBy("timestamp", "desc"));
  
  globalUnsubscribe = onSnapshot(q, (snapshot) => {
    if (!auth.currentUser || auth.currentUser.uid !== uid) {
      console.log("[SocialListener] Auth mudou ou desligou. Parando.");
      stopSocialListener();
      return;
    }
    const invites: GameInvite[] = snapshot.docs.map(doc => ({ id: doc.id, ...(doc.data() as any) }));
    onUpdate(invites);
  }, (err) => {
    console.error("[SocialListener] Erro Crítico de Permissão ou Snapshot:", err);
    // Se for erro de permissão, pode ser regra desalinhada ou auth não pronto
    if (err.message.includes("permissions")) {
       console.error("DETALHES PERMISSÃO: Verifique se as regras permitem ler social_notifications com targetUid =", uid);
    }
    stopSocialListener();
  });
}

export function stopSocialListener() {
  if (globalUnsubscribe) {
    globalUnsubscribe();
    globalUnsubscribe = null;
  }
}
