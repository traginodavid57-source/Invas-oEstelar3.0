"use client";

import { useGameStore } from "@/lib/store";
import { motion } from "motion/react";
import { Trophy, Shield, Crosshair, Coins, Lock } from "lucide-react";

const ACHIEVEMENTS_METADATA = [
  {
    id: 'ASTEROIDE_HUNTER',
    name: 'Caçador de Asteroides',
    description: 'Destrua 500 meteoros (acumulativo).',
    icon: Crosshair,
    color: 'from-orange-500 to-red-600'
  },
  {
    id: 'SOLAR_SURVIVOR',
    name: 'Sobrevivente Solar',
    description: 'Sobreviva a uma Tempestade Solar sem levar dano.',
    icon: Shield,
    color: 'from-yellow-400 to-orange-500'
  },
  {
    id: 'BOSS_SLAYER',
    name: 'Exterminador de Chefes',
    description: 'Derrote o Boss de Elite (10.000 pontos).',
    icon: Trophy,
    color: 'from-purple-500 to-blue-600'
  },
  {
    id: 'SPACE_RICH',
    name: 'Magnata Espacial',
    description: 'Tenha mais de 1.000.000 de moedas no saldo.',
    icon: Coins,
    color: 'from-emerald-400 to-cyan-500'
  },
  {
    id: 'VETERANO_NEBULOSA',
    name: 'Veterano da Nebulosa',
    description: 'Derrote o segundo Boss (O Destruidor) aos 20.000 pontos.',
    icon: Trophy,
    color: 'from-fuchsia-500 to-purple-700'
  }
];

export default function AchievementsScreen() {
  const { profile } = useGameStore();
  const unlockedIds = profile.achievements?.map(a => a.id) || [];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h3 className="text-xl font-black text-white uppercase tracking-wider font-orbitron">
          🎖️ Galeria de Medalhas
        </h3>
        <p className="text-white/40 text-[10px] uppercase tracking-widest">
          {unlockedIds.length} de {ACHIEVEMENTS_METADATA.length} Conquistas Desbloqueadas
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {ACHIEVEMENTS_METADATA.map((ach, idx) => {
          const isUnlocked = unlockedIds.includes(ach.id);
          const Icon = ach.icon;
          const unlockData = profile.achievements?.find(a => a.id === ach.id);

          return (
            <motion.div
              key={ach.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.1 }}
              className={`relative overflow-hidden group rounded-2xl border-2 transition-all duration-500 ${
                isUnlocked 
                  ? 'bg-black/40 border-white/20' 
                  : 'bg-black/60 border-white/5 opacity-60'
              }`}
            >
              {isUnlocked && (
                <div className={`absolute inset-0 bg-gradient-to-r ${ach.color} opacity-[0.03] group-hover:opacity-[0.08] transition-opacity`} />
              )}

              <div className="p-4 flex items-center gap-5 relative z-10">
                <div className={`w-14 h-14 rounded-xl flex items-center justify-center relative ${
                  isUnlocked 
                    ? `bg-gradient-to-br ${ach.color} shadow-[0_0_20px_rgba(255,255,255,0.1)]` 
                    : 'bg-white/5'
                }`}>
                  {isUnlocked ? (
                    <Icon className="w-7 h-7 text-white" />
                  ) : (
                    <Lock className="w-6 h-6 text-white/20" />
                  )}
                  
                  {isUnlocked && (
                     <div className="absolute -top-1 -right-1 w-4 h-4 bg-white rounded-full flex items-center justify-center">
                        <div className={`w-2 h-2 rounded-full bg-gradient-to-br ${ach.color}`} />
                     </div>
                  )}
                </div>

                <div className="flex-1 flex flex-col">
                  <div className="flex justify-between items-start">
                    <span className={`font-black text-sm uppercase tracking-tighter ${isUnlocked ? 'text-white' : 'text-white/40'}`}>
                      {ach.name}
                    </span>
                    {isUnlocked && unlockData && (
                      <span className="text-[8px] text-white/30 font-mono">
                        {new Date(unlockData.unlockedAt).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                  <p className="text-white/40 text-[10px] leading-relaxed mt-1">
                    {ach.description}
                  </p>
                </div>
              </div>

              {/* Progress Bar placeholder if needed (optional for future) */}
              {!isUnlocked && ach.id === 'ASTEROIDE_HUNTER' && (
                 <div className="px-4 pb-3">
                    <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                       <div 
                        className="h-full bg-white/20" 
                        style={{ width: `${Math.min(100, ((profile.enemiesKilled || 0) / 500) * 100)}%` }}
                       />
                    </div>
                    <div className="flex justify-between mt-1">
                       <span className="text-[7px] text-white/20 uppercase font-bold">Progresso</span>
                       <span className="text-[7px] text-white/20 font-mono">{(profile.enemiesKilled || 0)} / 500</span>
                    </div>
                 </div>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
