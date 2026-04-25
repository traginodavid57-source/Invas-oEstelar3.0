"use client";

import { useGameStore } from "@/lib/store";
import Button from "@/components/ui/Button";
import { motion, AnimatePresence } from "motion/react";
import { X, Calendar, Target, Coins, Check } from "lucide-react";

export default function RewardsModal() {
  const { 
    profile, claimCheckIn, claimMissionReward, 
    isRewardsModalOpen, setIsRewardsModalOpen, 
    rewardsTab, setRewardsTab 
  } = useGameStore();

  if (!isRewardsModalOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[1000] bg-black/85 backdrop-blur-xl flex items-center justify-center p-4 overflow-y-auto pointer-events-auto"
      >
        <motion.div
          initial={{ scale: 0.9, y: 30 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.9, y: 30 }}
          className="w-full max-w-lg glass rounded-[3rem] border-2 border-yellow-500/30 overflow-hidden relative shadow-[0_0_100px_rgba(255,215,0,0.15)] flex flex-col max-h-[90vh]"
        >
          {/* Header */}
          <div className="p-8 pb-4 flex flex-col gap-6">
             <button onClick={() => setIsRewardsModalOpen(false)} className="absolute top-8 right-8 text-white/40 hover:text-white z-10 transition-colors">
               <X className="w-6 h-6" />
             </button>
             
             <h2 className="text-3xl font-black text-center uppercase tracking-[0.2em] text-yellow-500 drop-shadow-[0_0_10px_rgba(255,215,0,0.5)] font-orbitron">
               RECOMPENSAS
             </h2>

             {/* Tabs */}
             <div className="flex bg-white/5 p-1 rounded-2xl border border-white/10">
                <button 
                  onClick={() => setRewardsTab("checkin")}
                  className={`flex-1 py-3 font-orbitron font-bold text-xs uppercase tracking-widest rounded-xl transition-all flex items-center justify-center gap-2 ${rewardsTab === 'checkin' ? 'bg-yellow-500 text-black shadow-lg' : 'text-white/40 hover:text-white'}`}
                >
                   <Calendar className="w-4 h-4" />
                   Check-in
                </button>
                <button 
                  onClick={() => setRewardsTab("missions")}
                  className={`flex-1 py-3 font-orbitron font-bold text-xs uppercase tracking-widest rounded-xl transition-all flex items-center justify-center gap-2 ${rewardsTab === 'missions' ? 'bg-yellow-500 text-black shadow-lg' : 'text-white/40 hover:text-white'}`}
                >
                   <Target className="w-4 h-4" />
                   Missões
                </button>
             </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-8 pt-0 pb-10 custom-scrollbar">
             {rewardsTab === "checkin" ? (
                <div className="flex flex-col gap-8">
                   <div className="grid grid-cols-4 gap-3">
                      {[1, 2, 3, 4, 5, 6, 7].map((day) => {
                         const REWARDS = [0, 100, 200, 300, 400, 600, 800, 1000];
                         const isCurrent = (profile.consecutiveDays % 7 || 0) + 1 === day && profile.lastCheckInDate !== new Date().toISOString().split('T')[0];
                         const isClaimed = day <= (profile.consecutiveDays % 7 || 0) && profile.consecutiveDays > 0;
                         const isClaimedToday = (profile.consecutiveDays % 8 || 0) >= day && profile.lastCheckInDate === new Date().toISOString().split('T')[0];
                         
                         const claimed = isClaimed || isClaimedToday;

                         return (
                            <div 
                              key={day} 
                              className={`relative flex flex-col items-center justify-center p-3 rounded-2xl border-2 transition-all aspect-square ${
                                day === 7 ? 'col-span-2' : ''
                              } ${
                                isCurrent ? 'bg-yellow-500/20 border-yellow-500 shadow-[0_0_15px_rgba(255,215,0,0.3)]' : 
                                claimed ? 'bg-white/5 border-white/5 opacity-50' : 'bg-white/5 border-white/10'
                              }`}
                            >
                               <span className="text-[8px] font-bold uppercase tracking-tighter text-white/40 mb-1">Dia {day}</span>
                               <div className={`relative ${claimed ? 'grayscale' : ''}`}>
                                  <Coins className={`w-6 h-6 ${day === 7 ? 'w-10 h-10' : ''} text-yellow-500 mb-1`} />
                                  {claimed && <div className="absolute inset-0 flex items-center justify-center"><Check className="w-6 h-6 text-[#00ffaa]" /></div>}
                               </div>
                               <span className="text-[10px] font-black text-white">+{REWARDS[day]}</span>
                            </div>
                         );
                      })}
                   </div>

                   <div className="bg-yellow-500/10 p-5 rounded-3xl border border-yellow-500/20 text-center">
                      <h4 className="text-sm font-black text-yellow-500 uppercase tracking-widest mb-1">Status da Aliança</h4>
                      <p className="text-white/60 text-xs italic">
                        {profile.lastCheckInDate === new Date().toISOString().split('T')[0] 
                          ? `Check-in realizado! Volte amanhã para o dia ${((profile.consecutiveDays % 7) + 1)}.` 
                          : `Você está no dia ${(profile.consecutiveDays % 7) + 1} da expedição.`
                        }
                      </p>
                   </div>

                   <Button 
                      variant="primary" 
                      className="py-5 bg-yellow-500 text-black hover:bg-yellow-400 disabled:opacity-30 shadow-[0_0_20px_rgba(255,215,0,0.3)]"
                      onClick={async () => {
                         try {
                            await claimCheckIn();
                            alert("Recompensa diária resgatada!");
                         } catch (e) {
                            console.error(e);
                         }
                      }}
                      disabled={profile.lastCheckInDate === new Date().toISOString().split('T')[0]}
                   >
                      {profile.lastCheckInDate === new Date().toISOString().split('T')[0] ? "Amanhã tem mais!" : "RESGATAR RECOMPENSA"}
                   </Button>
                </div>
             ) : (
                <div className="flex flex-col gap-4">
                   {(profile.dailyMissions || []).length === 0 ? (
                      <div className="py-20 flex flex-col items-center gap-4 text-center opacity-30">
                         <Target className="w-12 h-12" />
                         <p className="italic text-sm">Nenhuma missão captada pelos radares...</p>
                      </div>
                   ) : (
                      (profile.dailyMissions || []).map((m) => {
                         const progress = (m.progress / m.target) * 100;
                         const canClaim = progress >= 100 && !m.claimed;

                         return (
                            <div key={m.id} className={`p-5 rounded-3xl border-2 transition-all ${m.claimed ? 'bg-white/5 border-white/5 opacity-50' : 'bg-white/5 border-white/10'}`}>
                               <div className="flex justify-between items-start mb-3">
                                  <div className="flex flex-col">
                                     <span className="text-white font-bold text-sm tracking-wide">{m.description}</span>
                                     <span className="text-yellow-500 font-bold text-xs uppercase">+{m.reward} Moedas</span>
                                  </div>
                                  {m.claimed && <Check className="text-[#00ffaa] w-5 h-5 flex-shrink-0" />}
                               </div>

                               {/* Progress Bar */}
                               <div className="h-4 bg-black/40 rounded-full border border-white/5 overflow-hidden mb-4 relative">
                                  <motion.div 
                                    initial={{ width: 0 }}
                                    animate={{ width: `${progress}%` }}
                                    className={`h-full ${canClaim ? 'bg-[#00ffaa]' : 'bg-yellow-500'} shadow-[0_0_10px_rgba(255,215,0,0.3)]`}
                                  />
                                  <span className="absolute inset-0 flex items-center justify-center text-[10px] font-black mix-blend-difference text-white uppercase tracking-tighter">
                                    {m.progress} / {m.target}
                                  </span>
                               </div>

                               {!m.claimed && (
                                  <Button 
                                    variant="primary" 
                                    className={`w-full py-3 text-xs tracking-widest ${canClaim ? 'bg-[#00ffaa] text-black hover:bg-[#00ffcc] shadow-[0_0_15px_rgba(0,255,170,0.3)]' : 'bg-white/10 text-white/40 cursor-not-allowed'}`}
                                    disabled={!canClaim}
                                    onClick={() => claimMissionReward(m.id)}
                                  >
                                    {canClaim ? "RESGATAR RECOMPENSA" : "EM PROGRESSO"}
                                  </Button>
                               )}
                            </div>
                         );
                      })
                   )}
                </div>
             )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
