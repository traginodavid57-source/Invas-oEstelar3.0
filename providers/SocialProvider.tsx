"use client";

import React, { createContext, useContext, useEffect, useState, useRef } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import { startSocialListener, stopSocialListener } from "@/lib/social-listener";
import { startFriendListener, stopFriendListener } from "@/lib/friend-listener";
import { doc, updateDoc, addDoc, collection } from "firebase/firestore";
import { assertAuth } from "@/lib/firestore-debug";
import { motion, AnimatePresence } from "motion/react";
import { Gamepad2, X, Check, UserPlus } from "lucide-react";
import Button from "@/components/ui/Button";
import { useRouter } from "next/navigation";

import { useGameStore } from "@/lib/store";

interface NotificationItem {
  id: string;
  fromId?: string;
  receiverId?: string;
  fromName: string;
  type?: string;
  sessionId?: string;
  mode?: string;
}

const SocialContext = createContext<any>(undefined);

export function SocialProvider({ children }: { children: React.ReactNode }) {
  const [gameInvites, setGameInvites] = useState<NotificationItem[]>([]);
  const [friendRequests, setFriendRequests] = useState<NotificationItem[]>([]);
  const [activeInvite, setActiveInvite] = useState<NotificationItem | null>(null);
  const processedRef = useRef<Set<string>>(new Set());
  const router = useRouter();
  
  const { profile, setMultiplayer, setGameMode, setPhase, setGameStatus, setScreen, isAuthReady, user } = useGameStore();
  const initializedListeners = useRef(false);

  useEffect(() => {
    if (isAuthReady && user?.uid && !initializedListeners.current) {
      startSocialListener(user.uid, (invites: any[]) => setGameInvites(invites));
      startFriendListener(user.uid, (requests: any[]) => setFriendRequests(requests));
      initializedListeners.current = true;
    } else if (!user?.uid) {
      stopSocialListener();
      stopFriendListener();
      setGameInvites([]);
      setFriendRequests([]);
      setActiveInvite(null);
      processedRef.current.clear();
      initializedListeners.current = false;
    }

    return () => {
      // Only stop if the component unmounts or if user.uid becomes null
      if (!user?.uid) {
        stopSocialListener();
        stopFriendListener();
      }
    };
  }, [isAuthReady, user?.uid, setGameInvites, setFriendRequests, setMultiplayer, setGameMode, setPhase, setGameStatus, setScreen]);

  useEffect(() => {
    const all = [...gameInvites, ...friendRequests];
    if (all.length > 0) {
      const latest = all[0];
      if (!processedRef.current.has(latest.id)) {
        setActiveInvite(latest);
        processedRef.current.add(latest.id);
      }
    }
  }, [gameInvites, friendRequests]);

  const handleResponse = async (item: NotificationItem, status: 'accepted' | 'rejected') => {
    if (!assertAuth("SocialProvider handleResponse")) return;
    try {
      if (item.type === "friend_request") {
        if (status === "accepted") {
          const myUid = user?.uid;
          if (!myUid) {
            console.error("UID não disponível para aceitar amizade");
            return;
          }
          await addDoc(collection(db, "friends"), { 
            users: [item.fromId, item.receiverId || myUid], 
            createdAt: Date.now() 
          });
        }
        await updateDoc(doc(db, "friend_requests", item.id), { status, respondedAt: Date.now() });
      } else {
        await updateDoc(doc(db, "social_notifications", item.id), { status, respondedAt: Date.now() });
        if (status === "accepted" && item.sessionId) {
          // Sync with game store
          setMultiplayer({
            isCoop: true,
            sessionId: item.sessionId,
            partner: { id: item.fromId || "", name: item.fromName, avatar: "👽", x: 0, y: 0, lives: 3, isDead: false }
          });
          setGameMode((item.mode as any) || "classic");
          setPhase(1);
          setGameStatus("playing");
          setScreen("game");
        }
      }
      setActiveInvite(null);
    } catch (e) { console.error("Erro:", e); }
  };

  return (
    <SocialContext.Provider value={{ activeInvite, handleResponse }}>
      {children}
      <AnimatePresence>
        {activeInvite && (
          <motion.div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm">
            <div className="bg-zinc-900 border border-white/10 p-8 rounded-[2.5rem] text-center w-[360px] shadow-2xl">
              {activeInvite.type === "friend_request" ? (
                <>
                  <div className="w-20 h-20 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                    <UserPlus className="w-10 h-10 text-blue-400" />
                  </div>
                  <h2 className="text-white text-2xl font-bold mb-2">Pedido de Aliança</h2>
                  <p className="text-gray-400 mb-8">{activeInvite.fromName} quer se juntar à sua frota!</p>
                </>
              ) : (
                <>
                  <div className="w-20 h-20 bg-purple-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                    <Gamepad2 className="w-10 h-10 text-purple-400" />
                  </div>
                  <h2 className="text-white text-2xl font-bold mb-2">Desafio Recebido!</h2>
                  <p className="text-gray-400 mb-8">{activeInvite.fromName} te convocou para uma missão!</p>
                </>
              )}
              <div className="flex flex-col gap-3">
                <Button className="w-full py-4 text-lg" onClick={() => handleResponse(activeInvite, "accepted")}>
                  <Check className="mr-2" /> Aceitar
                </Button>
                <Button variant="secondary" className="w-full py-4 text-lg" onClick={() => handleResponse(activeInvite, "rejected")}>
                  <X className="mr-2" /> Recusar
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </SocialContext.Provider>
  );
}

export const useSocial = () => {
  const context = useContext(SocialContext);
  if (!context) throw new Error("useSocial deve estar dentro do provider");
  return context;
};
