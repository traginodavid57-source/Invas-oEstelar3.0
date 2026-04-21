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
  invites: NotificationItem[];
  activeInvite: NotificationItem | null;
  dismissInvite: (id: string) => void;
}

const SocialContext = createContext<SocialContextType | undefined>(undefined);

export function SocialProvider({ children }: { children: React.ReactNode }) {
  const [invites, setInvites] = useState<NotificationItem[]>([]);
  const [friendRequests, setFriendRequests] = useState<NotificationItem[]>([]);
  const [activeInvite, setActiveInvite] = useState<NotificationItem | null>(null);
  const [mounted, setMounted] = useState(false);
  const processedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;

    const unsubAuth = onAuthStateChanged(auth, (user) => {
      if (user) {
        console.log("[SocialProvider] Usuário autenticado");

        // 🎮 Convites de jogo
        startSocialListener(user.uid, (gameList) => {
          setInvites(gameList);
        });

        // 👤 Pedidos de amizade
        startFriendListener(user.uid, (friendList) => {
          setFriendRequests(friendList);
        });

      } else {
        stopSocialListener();
        stopFriendListener();
        setInvites([]);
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
  }, [mounted]);

  // 🔥 Junta tudo em uma lista só
  useEffect(() => {
    const all = [...invites, ...friendRequests];

    if (all.length > 0) {
      const latest = all[0];

      if (!processedRef.current.has(latest.id)) {
        setActiveInvite(latest);
        processedRef.current.add(latest.id);
      }
    }
  }, [invites, friendRequests]);

  const dismissInvite = () => {
    setActiveInvite(null);
  };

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
      console.error("[SocialProvider] Erro:", e);
    }
  };

  return (
    <SocialContext.Provider value={{ invites, activeInvite, dismissInvite }}>
      {children}

      {mounted && (
        <AnimatePresence>
          {activeInvite && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 50 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 50 }}
              className="fixed inset-0 z-[9999] flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm"
            >
              <div className="glass-panel p-8 rounded-[2.5rem] border-2 border-purple-500/50 max-w-sm w-full text-center">

                {/* 🔄 Tipo dinâmico */}
                {activeInvite.type === "friend_request" ? (
                  <>
                    <UserPlus className="w-10 h-10 text-blue-400 mx-auto mb-4" />
                    <h2 className="text-xl text-white font-bold mb-2">
                      Pedido de amizade
                    </h2>
                    <p className="text-white/70 mb-6">
                      {activeInvite.fromName} quer ser seu amigo
                    </p>
                  </>
                ) : (
                  <>
                    <Gamepad2 className="w-10 h-10 text-purple-400 mx-auto mb-4" />
                    <h2 className="text-xl text-white font-bold mb-2">
                      Desafio recebido
                    </h2>
                    <p className="text-white/70 mb-6">
                      {activeInvite.fromName} te desafiou!
                    </p>
                  </>
                )}

                <div className="flex flex-col gap-3">
                  <Button
                    variant="primary"
                    onClick={() => handleResponse(activeInvite, "accepted")}
                  >
                    <Check className="w-4 h-4 mr-2" />
                    Aceitar
                  </Button>

                  <Button
                    variant="secondary"
                    onClick={() => handleResponse(activeInvite, "rejected")}
                  >
                    <X className="w-4 h-4 mr-2" />
                    Recusar
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </SocialContext.Provider>
  );
}

export const useSocial = () => {
  const context = useContext(SocialContext);
  if (!context) {
    throw new Error("useSocial deve ser usado dentro do SocialProvider");
  }
  return context;
};
