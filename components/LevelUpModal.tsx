"use client";

import { useGameStore } from "@/lib/store";
import { motion, AnimatePresence } from "motion/react";
import { Trophy, Star, Gift, Coins, Inbox, Sparkles, X } from "lucide-react";
import Button from "./ui/Button";

export default function LevelUpModal() {
  const { isLevelUpModalOpen, setIsLevelUpModalOpen, lastLevelUpRewards, setIsPaused } = useGameStore();

  if (!isLevelUpModalOpen || !lastLevelUpRewards) return null;

  const handleCollect = () => {
    setIsLevelUpModalOpen(false);
    setIsPaused(false);
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/90 backdrop-blur-xl"
      >
        <motion.div
          initial={{ scale: 0.8, y: 50, rotateX: 20 }}
          animate={{ scale: 1, y: 0, rotateX: 0 }}
          exit={{ scale: 0.8, y: 50, rotateX: 20 }}
          className="w-full max-w-md bg-[#05020a] border-2 border-[#c084fc] rounded-[3rem] p-8 flex flex-col items-center text-center shadow-[0_0_80px_rgba(192,132,252,0.4)] relative"
        >
          {/* Neon Glow Effect */}
          <div className="absolute inset-x-0 -top-px h-1 bg-gradient-to-r from-transparent via-[#c084fc] to-transparent shadow-[0_0_20px_#c084fc]" />
          
          <div className="w-24 h-24 bg-gradient-to-br from-[#c084fc] to-[#a855f7] rounded-3xl flex items-center justify-center mb-6 shadow-[0_0_40px_rgba(192,132,252,0.6)] rotate-6">
            <Trophy className="w-12 h-12 text-white" />
          </div>

          <motion.h2 
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-[#c084fc] to-white mb-2 uppercase tracking-tighter italic"
          >
            LEVEL UP!
          </motion.h2>

          <p className="text-white/60 text-sm font-bold uppercase tracking-[0.2em] mb-8">
            Você alcançou o <span className="text-white">Nível {lastLevelUpRewards.level}</span>!
          </p>

          <div className="w-full bg-white/5 rounded-[2rem] p-6 border border-white/10 flex flex-col gap-4 mb-8">
            <div className="flex items-center gap-3">
               <Sparkles className="w-4 h-4 text-yellow-400" />
               <span className="text-[10px] font-black text-white/40 uppercase tracking-widest">Recompensas Desbloqueadas</span>
            </div>

            <div className="flex flex-col gap-3">
              {/* Moedas */}
              <div className="flex items-center justify-between p-3 bg-white/5 rounded-2xl border border-white/5">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-yellow-500/20 rounded-lg flex items-center justify-center">
                    <Coins className="w-4 h-4 text-yellow-500" />
                  </div>
                  <span className="text-sm font-black text-white uppercase italic">+{lastLevelUpRewards.coins} Moedas</span>
                </div>
                <div className="bg-yellow-500/20 text-yellow-500 px-2 py-0.5 rounded-full text-[8px] font-bold">RETIRO</div>
              </div>

              {/* Itens */}
              <div className="flex items-center justify-between p-3 bg-white/5 rounded-2xl border border-white/5">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-[#00ffaa]/20 rounded-lg flex items-center justify-center">
                    <Inbox className="w-4 h-4 text-[#00ffaa]" />
                  </div>
                  <span className="text-sm font-black text-white uppercase italic truncate max-w-[150px]">{lastLevelUpRewards.item}</span>
                </div>
                <div className="bg-[#00ffaa]/20 text-[#00ffaa] px-2 py-0.5 rounded-full text-[8px] font-bold">NOVO</div>
              </div>

              {/* Exclusivo */}
              {lastLevelUpRewards.exclusive && (
                <div className="flex items-center justify-between p-3 bg-gradient-to-r from-[#c084fc]/20 to-transparent rounded-2xl border border-[#c084fc]/30">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-[#c084fc]/20 rounded-lg flex items-center justify-center">
                      <Star className="w-4 h-4 text-[#c084fc]" />
                    </div>
                    <span className="text-sm font-black text-[#c084fc] uppercase italic truncate max-w-[150px]">{lastLevelUpRewards.exclusive}</span>
                  </div>
                  <div className="bg-[#c084fc] text-black px-2 py-0.5 rounded-full text-[8px] font-black">EXCLUSIVO</div>
                </div>
              )}
            </div>
          </div>

          <div className="w-full">
            <Button
              onClick={handleCollect}
              className="w-full bg-[#c084fc] hover:bg-[#a855f7] text-white py-4 text-base font-black rounded-full shadow-[0_10px_20px_rgba(192,132,252,0.3)]"
            >
              COLETAR RECOMPENSAS
            </Button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
