"use client";

import { useGameStore } from "@/lib/store";
import Button from "@/components/ui/Button";
import { motion, AnimatePresence } from "motion/react";
import { Trophy, RefreshCcw, Home, Star } from "lucide-react";
import { useEffect, useState } from "react";
import {
  collection,
  addDoc,
  query,
  where,
  getDocs,
  updateDoc,
  doc,
  getDoc,
  setDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { assertAuth } from "@/lib/firestore-debug";
import { SKINS_CONFIG } from "@/lib/skins";

export default function GameOverScreen() {
  const { 
    setScreen, currentScore, profile, updateProfile, sessionUnlocks, user, isAuthReady,
    hasLevelUpPending, setHasLevelUpPending, setIsLevelUpModalOpen, lastLevelUpRewards 
  } = useGameStore();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const isNewRecord = currentScore > profile.highScore;

  const saveToLeaderboard = async () => {
    if (currentScore === 0 || !user || !user.uid || !isAuthReady) return;
    if (!assertAuth("GameOverScreen saveToLeaderboard")) return;
    setSaving(true);
    try {
      const placarRef = doc(db, "placar", user.uid);
      const snap = await getDoc(placarRef);

      if (snap.exists()) {
        const data = snap.data();
        if (currentScore > (data.pontos || 0)) {
           await updateDoc(placarRef, { 
             pontos: currentScore,
             nome: profile.name, // Ensure name is sync'd
             avatar: profile.avatar // Update avatar with new record
           });
        } else {
           // Even if score is lower, keep avatar and name updated
           await updateDoc(placarRef, { 
             avatar: profile.avatar,
             nome: profile.name
           });
        }
      } else {
        await setDoc(placarRef, {
          nome: profile.name,
          pontos: currentScore,
          avatar: profile.avatar,
          uid: user.uid // Redundant but good for indexing if needed
        });
      }
      setSaved(true);
    } catch (e) {
      console.error("Leaderboard Save Error:", e);
    } finally {
      setSaving(false);
    }
  };

  const unlockedNames = SKINS_CONFIG.filter(s => sessionUnlocks.includes(s.id)).map(s => s.name);

  useEffect(() => {
    // Save to global leaderboard automatically via user uid
    if (isAuthReady && user?.uid) {
      saveToLeaderboard();
    }

    // Trigger Level Up Modal if pending (HOTFIX v8.2)
    if (hasLevelUpPending && lastLevelUpRewards) {
      setTimeout(() => {
        setIsLevelUpModalOpen(true);
        setHasLevelUpPending(false);
      }, 1500); 
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid, isAuthReady, hasLevelUpPending]);

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center p-6 z-40 bg-black/60 backdrop-blur-sm">
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        className="glass-panel p-8 rounded-[2rem] w-full max-w-sm flex flex-col items-center shadow-[0_0_50px_rgba(255,0,0,0.2)] border-red-500/30"
      >
        <h2 className="text-4xl font-black uppercase tracking-[0.2em] text-transparent bg-clip-text bg-gradient-to-r from-red-400 to-red-600 mb-6 drop-shadow-[0_0_10px_rgba(255,0,0,0.8)]">
          Destruído
        </h2>

        <div className="w-full flex flex-col items-center bg-black/40 rounded-2xl p-6 border border-white/10 mb-6 relative">
          {isNewRecord && (
            <div className="absolute -top-3 bg-gradient-to-r from-yellow-400 to-orange-500 text-black text-[10px] uppercase font-black tracking-widest px-3 py-1 rounded-full shadow-[0_0_15px_rgba(255,215,0,0.6)]">
              Novo Recorde!
            </div>
          )}

          <span className="text-[#9aaec2] text-xs uppercase tracking-widest mb-1">
            Pontuação Final
          </span>
          <span className="text-5xl font-black text-[#00d2ff] drop-shadow-[0_0_15px_rgba(0,210,255,0.6)] mb-4">
            {currentScore}
          </span>

          <div className="flex items-center gap-2 text-sm">
            <Trophy className="w-4 h-4 text-yellow-500" />
            <span className="text-gray-400 uppercase tracking-wider text-[10px]">
              Melhor:{" "}
              <span className="text-white font-bold">
                {Math.max(profile.highScore, currentScore)}
              </span>
            </span>
          </div>
        </div>

        <AnimatePresence>
          {unlockedNames.length > 0 && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              className="w-full bg-gradient-to-r from-purple-500/20 to-[#00d2ff]/20 border border-[#c084fc]/30 rounded-xl p-3 mb-6 flex flex-col items-center text-center"
            >
              <Star className="w-6 h-6 text-[#00ffaa] mb-1" />
              <span className="text-[10px] text-[#00ffaa] uppercase tracking-widest font-bold">
                Recompensa Desbloqueada!
              </span>
              <span className="text-sm text-white font-bold">
                {unlockedNames.join(", ")}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="text-[10px] text-gray-500 uppercase tracking-widest mb-6 h-4">
          {saving
            ? "Registrando no ranking..."
            : saved
              ? "Placar atualizado!"
              : " "}
        </div>

        <div className="w-full flex flex-col gap-3">
          <Button
            variant="primary"
            onClick={() => setScreen("game")}
            className="py-4 text-lg"
          >
            <RefreshCcw className="w-5 h-5" />
            Tentar Novamente
          </Button>
          <Button variant="secondary" onClick={() => setScreen("menu")}>
            <Home className="w-5 h-5" />
            Menu Principal
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
