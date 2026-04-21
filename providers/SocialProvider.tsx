"use client";

import React, { createContext, useContext, useEffect, useState, useRef } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import { startSocialListener, stopSocialListener } from "@/lib/social-listener";
import { startFriendListener, stopFriendListener } from "@/lib/friend-listener";
import { doc, updateDoc } from "firebase/firestore";
import { motion, AnimatePresence } from "motion/react";
import { Gamepad2, X, Check, UserPlus } from "lucide-react";
import Button from "@/components/ui/Button";

interface NotificationItem {
  id: string;
  fromName: string;
  type?: string;
}

interface SocialContextType {
  activeInvite: NotificationItem | null;
}

const SocialContext = createContext<SocialContextType | undefined>(undefined);

export function SocialProvider({ children }: { children: React.ReactNode }) {
  const [gameInvites, setGameInvites] = useState<NotificationItem[]>([]);
  const [friendRequests, setFriendRequests] = useState<NotificationItem[]>([]);
  const [activeInvite, setActiveInvite] = useState<NotificationItem | null>(null);
  const processedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      if (user) {
        startSocialListener(user.uid, setGameInvites);
        startFriendListener(user.uid, setFriendRequests);
      } else {
        stopSocialListener();
        stopFriendListener();
        setGameInvites([]);
        setFriendRequests([]);
        setActiveInvite(null);
        processedRef.current.clear();
      }
    });

    return () => {
      unsubAuth();
      stopSocialListener();
      stopFriendListener();
    };
  }, []);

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
    try {
      if (item.type === "friend_request") {
        await updateDoc(doc(db, "friend_requests", item.id), {
          status,
          respondedAt: Date.now()
        });
      } else {
        await updateDoc(doc(db, "social_notifications", item.id), {
          status,
          respondedAt: Date.now()
        });
      }

      setActiveInvite(null);
    } catch (e) {
      console.error("Erro:", e);
    }
  };

  return (
    <SocialContext.Provider value={{ activeInvite }}>
      {children}

      <AnimatePresence>
        {activeInvite && (
          <motion.div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60"
          >
            <div className="bg-zinc-900 p-6 rounded-2xl text-center w-[300px]">

              {activeInvite.type === "friend_request" ? (
                <>
                  <UserPlus className="mx-auto mb-4 text-blue-400" />
                  <h2 className="text-white text-lg mb-2">Pedido de amizade</h2>
                  <p className="text-gray-400 mb-4">
                    {activeInvite.fromName} quer ser seu amigo
                  </p>
                </>
              ) : (
                <>
                  <Gamepad2 className="mx-auto mb-4 text-purple-400" />
                  <h2 className="text-white text-lg mb-2">Desafio recebido</h2>
                  <p className="text-gray-400 mb-4">
                    {activeInvite.fromName} te desafiou
                  </p>
                </>
              )}

              <div className="flex gap-2">
                <Button onClick={() => handleResponse(activeInvite, "accepted")}>
                  <Check /> Aceitar
                </Button>
                <Button onClick={() => handleResponse(activeInvite, "rejected")}>
                  <X /> Recusar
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
