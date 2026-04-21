"use client";

import React, { createContext, useContext, useEffect, useState, useRef } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import { 
  startSocialListener, 
  stopSocialListener, 
  GameInvite 
} from "@/lib/social-listener";
import { doc, updateDoc, deleteDoc } from "firebase/firestore";
import { motion, AnimatePresence } from "motion/react";
import { Gamepad2, X, Check } from "lucide-react";
import Button from "@/components/ui/Button";

interface SocialContextType {
  invites: GameInvite[];
  activeInvite: GameInvite | null;
  dismissInvite: (id: string) => void;
}

const SocialContext = createContext<SocialContextType | undefined>(undefined);

export function SocialProvider({ children }: { children: React.ReactNode }) {
  const [invites, setInvites] = useState<GameInvite[]>([]);
  const [activeInvite, setActiveInvite] = useState<GameInvite | null>(null);
  const [mounted, setMounted] = useState(false);
  const processedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;

    // Detect login/logout state changes
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      if (user) {
        console.log("[SocialProvider] Usuário autenticado, iniciando listener.");
        startSocialListener(user.uid, (newList) => {
          setInvites(newList);
          
          // Logic: Auto-open the latest "unseen" invite
          if (newList.length > 0) {
            const latest = newList[0];
            if (!processedRef.current.has(latest.id)) {
              setActiveInvite(latest);
              processedRef.current.add(latest.id);
            }
          }
        });
      } else {
        console.log("[SocialProvider] Logout detectado, limpando listeners.");
        stopSocialListener();
        setInvites([]);
        setActiveInvite(null);
        processedRef.current.clear();
      }
    });

    return () => {
      unsubAuth();
      stopSocialListener();
    };
  }, [mounted]);

  const dismissInvite = async (id: string) => {
    setActiveInvite(null);
  };

  const handleResponse = async (id: string, status: 'aceito' | 'recusado') => {
    try {
      await updateDoc(doc(db, "convites", id), {
        status: status,
        respondedAt: Date.now()
      });
      setActiveInvite(null);
    } catch (e) {
      console.error("[SocialProvider] Erro ao responder convite:", e);
    }
  };

  return (
    <SocialContext.Provider value={{ invites, activeInvite, dismissInvite }}>
      {children}
      
      {/* Global Real-time Notification Modal - Only render on client to avoid hydration mismatch */}
      {mounted && (
        <AnimatePresence>
          {activeInvite && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 50 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 50 }}
              className="fixed inset-0 z-[9999] flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm pointer-events-auto"
            >
              <div className="glass-panel p-8 rounded-[2.5rem] border-2 border-purple-500/50 shadow-[0_0_50px_rgba(168,85,247,0.3)] max-w-sm w-full text-center">
                 <div className="w-16 h-16 rounded-full bg-purple-500/20 flex items-center justify-center mx-auto mb-6">
                   <Gamepad2 className="w-8 h-8 text-purple-400 animate-pulse" />
                 </div>
                 
                 <h2 className="text-xl font-black text-white uppercase tracking-widest mb-2">
                   DESAFIO RECEBIDO!
                 </h2>
                 
                 <p className="text-white/70 text-sm mb-8 px-4">
                   O piloto <span className="text-purple-400 font-bold">{activeInvite.fromName}</span> te convidou para uma missão!
                 </p>

                 <div className="flex flex-col gap-3">
                    <Button 
                      variant="primary" 
                      className="w-full py-4 bg-purple-600 hover:bg-purple-500 text-white font-bold"
                      onClick={() => handleResponse(activeInvite.id, 'aceito')}
                    >
                      <Check className="w-5 h-5 mr-2" />
                      ACEITAR O CHAMADO
                    </Button>
                    
                    <Button 
                      variant="secondary" 
                      className="w-full flex items-center justify-center"
                      onClick={() => handleResponse(activeInvite.id, 'recusado')}
                    >
                      <X className="w-4 h-4 mr-2" />
                      RECUSAR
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
  if (context === undefined) {
    throw new Error("useSocial must be used within a SocialProvider");
  }
  return context;
};
