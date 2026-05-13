"use client";

import { useGameStore } from "@/lib/store";
import { MILESTONES_REWARDS, calculateXP, calculateLevel } from "@/lib/milestones";
import { motion, AnimatePresence } from "motion/react";
import { X, Target, Gift, Star, Zap, Lock, CheckCircle2, Coins } from "lucide-react";
import { useEffect, useRef } from "react";

function BoxIcon({ className }: { className?: string }) {
  return (
    <svg 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2.5" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={className}
    >
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
      <path d="m3.3 7 8.7 5 8.7-5" />
      <path d="M12 22V12" />
    </svg>
  );
}

export default function GloryTrailModal() {
  const { profile, isGloryTrailOpen, setIsGloryTrailOpen } = useGameStore();
  const currentLevelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isGloryTrailOpen && currentLevelRef.current) {
      setTimeout(() => {
        currentLevelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 300);
    }
  }, [isGloryTrailOpen]);

  if (!isGloryTrailOpen) return null;

  const totalXP = calculateXP(profile.enemiesKilled || 0, profile.playedMatches || profile.totalGames || 0);
  const currentLevel = calculateLevel(totalXP);
  const nextLevelXP = currentLevel * 1000;
  const currentLevelXP = (currentLevel - 1) * 1000;
  const progressPercent = Math.min(100, ((totalXP - currentLevelXP) / 1000) * 100);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
      >
        <motion.div
          initial={{ scale: 0.9, y: 20 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.9, y: 20 }}
          className="w-full max-w-2xl bg-[#0a0a1a] border-2 border-[#00d2ff]/30 rounded-[2.5rem] overflow-hidden shadow-[0_0_100px_rgba(0,210,255,0.2)] flex flex-col h-[90vh]"
        >
          {/* Header */}
          <div className="relative p-8 bg-gradient-to-b from-[#00d2ff]/10 to-transparent border-b border-white/10 shrink-0">
            <button
              onClick={() => setIsGloryTrailOpen(false)}
              className="absolute top-6 right-6 w-10 h-10 bg-black/50 rounded-full flex items-center justify-center text-white hover:bg-white/10 transition-colors border border-white/10"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <Target className="w-5 h-5 text-[#00d2ff]" />
                <h2 className="text-2xl font-black text-white uppercase tracking-tighter italic">TRILHA DE GLÓRIA</h2>
              </div>
              <p className="text-[#00d2ff]/60 text-[10px] font-bold uppercase tracking-[0.3em]">PROGRESSÃO DE BATALHA ESTELAR</p>
            </div>

            {/* XP Summary Card */}
            <div className="mt-8 flex items-center gap-6 bg-white/5 p-6 rounded-3xl border border-white/10 backdrop-blur-sm">
                <div className="w-20 h-20 bg-gradient-to-br from-[#00d2ff] to-[#00ffaa] rounded-2xl flex flex-col items-center justify-center shadow-[0_0_30px_rgba(0,210,255,0.4)]">
                   <span className="text-[10px] font-black text-black/60 uppercase">NÍVEL</span>
                   <span className="text-3xl font-black text-black leading-none">{currentLevel}</span>
                </div>
                
                <div className="flex-1 flex flex-col gap-3">
                   <div className="flex justify-between items-end">
                      <div className="flex flex-col">
                         <span className="text-white font-bold text-sm tracking-wider uppercase">EXP EXPEDIÇÃO</span>
                         <span className="text-[10px] text-white/40 font-mono">{totalXP} / {nextLevelXP} XP</span>
                      </div>
                      <span className="text-[#00ffaa] text-xs font-black font-mono">{progressPercent.toFixed(0)}%</span>
                   </div>
                   
                   <div className="w-full h-3 bg-black/60 rounded-full overflow-hidden border border-white/10">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${progressPercent}%` }}
                        className="h-full bg-gradient-to-r from-[#00d2ff] to-[#00ffaa] shadow-[0_0_15px_rgba(0,210,255,0.5)]"
                      />
                   </div>
                </div>
            </div>
          </div>

          {/* Content - Rewards List */}
          <div className="flex-1 overflow-y-auto p-8 custom-scrollbar scroll-smooth flex flex-col gap-6">
             <div className="flex items-center gap-3">
                <Gift className="w-4 h-4 text-yellow-500" />
                <span className="text-[10px] font-black text-white/60 uppercase tracking-[0.2em]">PROGRESSO DA CARREIRA</span>
             </div>

             <div className="flex flex-col gap-4">
                {Array.from({ length: 100 }).map((_, i) => {
                   const level = i + 1;
                   const isPast = level < currentLevel;
                   const isCurrent = level === currentLevel;
                   const isMilestone = level % 5 === 0;
                   const coins = level * 500;
                   const milestoneReward = MILESTONES_REWARDS.find(m => m.level === level);

                   return (
                      <div 
                        key={level}
                        ref={isCurrent ? currentLevelRef : null}
                        className={`group relative p-5 rounded-3xl border transition-all ${
                          isCurrent 
                            ? 'bg-[#00d2ff]/10 border-[#00d2ff] shadow-[0_0_30px_rgba(0,210,255,0.2)]' 
                            : isPast 
                              ? 'bg-white/[0.02] border-white/5 opacity-60' 
                              : isMilestone 
                                ? 'bg-gradient-to-r from-yellow-500/10 to-orange-500/10 border-yellow-500/40 shadow-[0_0_30px_rgba(255,215,0,0.1)]' 
                                : 'bg-white/5 border-white/5 hover:border-white/10'
                        }`}
                      >
                         <div className="flex items-center gap-5">
                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-black text-xl transition-transform group-hover:scale-110 ${
                               isCurrent ? 'bg-[#00d2ff] text-black shadow-[0_0_20px_rgba(0,210,255,0.5)]' :
                               isMilestone ? 'bg-yellow-500 text-black shadow-[0_0_20px_rgba(255,215,0,0.5)]' : 'bg-white/5 text-white/40'
                            }`}>
                               {level}
                            </div>

                            <div className="flex-1 flex flex-col gap-1">
                               <div className="flex items-center gap-2">
                                  <span className={`font-black text-sm uppercase tracking-tight ${
                                    isCurrent ? 'text-[#00d2ff]' :
                                    isMilestone ? 'text-yellow-400' : 'text-white'
                                  }`}>
                                     {isMilestone ? milestoneReward?.name : `Recompensa Nível ${level}`}
                                  </span>
                                  {isMilestone && <Star className="w-3 h-3 text-yellow-500 fill-yellow-500 animate-pulse" />}
                                  {isCurrent && <Zap className="w-3 h-3 text-[#00ffaa] animate-pulse" />}
                               </div>
                               <div className="flex items-center gap-3">
                                  <div className="flex items-center gap-1">
                                     <Coins className="w-3 h-3 text-yellow-500" />
                                     <span className="text-[10px] font-bold text-white/50 uppercase">+{coins} MOEDAS</span>
                                  </div>
                                  <div className="flex items-center gap-1 border-l border-white/10 pl-3">
                                     <BoxIcon className="w-3 h-3 text-[#00ffaa]" />
                                     <span className="text-[10px] font-bold text-white/50 uppercase">+1 SUPRIMENTO</span>
                                  </div>
                               </div>
                            </div>

                            <div className="flex flex-col items-end gap-1">
                               {isPast ? (
                                  <div className="flex items-center gap-1.5 text-[#00ffaa] bg-[#00ffaa]/10 px-3 py-1 rounded-full border border-[#00ffaa]/20">
                                     <CheckCircle2 className="w-3 h-3" />
                                     <span className="text-[9px] font-black uppercase tracking-wider">COLETADO</span>
                                  </div>
                               ) : isCurrent ? (
                                  <div className="bg-[#00d2ff] text-black px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border border-white/20">
                                     ATUAL
                                  </div>
                               ) : isMilestone ? (
                                  <div className="bg-yellow-500 text-black px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border border-yellow-400">
                                     EXCLUSIVO
                                  </div>
                               ) : (
                                  <Lock className="w-4 h-4 text-white/20" />
                               )}
                            </div>
                         </div>
                      </div>
                   );
                })}
             </div>
          </div>

          {/* Footer Info */}
          <div className="p-6 bg-black/40 border-t border-white/5 flex justify-center shrink-0">
             <span className="text-[9px] text-white/30 font-bold uppercase tracking-[0.4em]">Ganhe XP destruindo inimigos e jogando partidas</span>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
