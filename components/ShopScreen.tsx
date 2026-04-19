"use client";

import { useState } from "react";
import { useGameStore } from "@/lib/store";
import Button from "@/components/ui/Button";
import { motion, AnimatePresence } from "motion/react";
import {
  ShoppingCart,
  ArrowLeft,
  Zap,
  Shield,
  Heart,
  Coins,
  ArrowUpCircle,
  Gem,
  Palette,
  CheckCircle2,
  Sparkles
} from "lucide-react";

// Existing upgrades
const UPGRADES = [
  { id: "damageLevel", name: "Dano do Tiro", icon: Zap, color: "text-yellow-400", glow: "shadow-yellow-400/20", basePrice: 100 },
  { id: "speedLevel", name: "Velocidade", icon: ArrowUpCircle, color: "text-[#00d2ff]", glow: "shadow-[#00d2ff]/20", basePrice: 100 },
  { id: "shieldTimeLevel", name: "Duração Escudo", icon: Shield, color: "text-[#00ffaa]", glow: "shadow-[#00ffaa]/20", basePrice: 150 },
  { id: "coinMultiplierLevel", name: "Multiplicador", icon: Coins, color: "text-[#c084fc]", glow: "shadow-[#c084fc]/20", basePrice: 200 },
  { id: "extraLifeLevel", name: "Vidas Extras", icon: Heart, color: "text-red-400", glow: "shadow-red-400/20", basePrice: 500 },
] as const;

// Define Skin Requirements
type Rarity = "Comum" | "Incomum" | "Rara" | "Lendária";
type Effect = "glow" | "particles" | "trail" | "animation";

interface SkinConfig {
  id: string;
  name: string;
  rarity: Rarity;
  effects: Effect[];
  previewColors: string[];
}

const SKINS: SkinConfig[] = [
  { id: "basic", name: "Estelar Clássica", rarity: "Comum", effects: [], previewColors: ["#00d2ff", "#0088cc"] },
  { id: "alt", name: "Fantasma Roxo", rarity: "Incomum", effects: ["glow"], previewColors: ["#a855f7", "#6b21a8"] },
  { id: "neon", name: "Neon Tóxico", rarity: "Incomum", effects: ["glow", "trail"], previewColors: ["#00ffaa", "#00aa77"] },
  { id: "rare", name: "Ouro Solar", rarity: "Rara", effects: ["glow", "particles", "trail"], previewColors: ["#facc15", "#ca8a04"] },
  { id: "legendary", name: "Rubi Carmesim", rarity: "Lendária", effects: ["glow", "particles", "trail", "animation"], previewColors: ["#ef4444", "#b91c1c"] },
];

// Dynamic Price Engine
const getDynamicPrice = (skin: SkinConfig) => {
  let min = 500, max = 1000;
  if (skin.rarity === "Incomum") { min = 1500; max = 2000; }
  else if (skin.rarity === "Rara") { min = 2500; max = 3000; }
  else if (skin.rarity === "Lendária") { min = 3500; max = 5000; }

  let score = 0;
  skin.effects.forEach(eff => {
    if (eff === "glow") score += 0.2; // 20% interval
    if (eff === "particles") score += 0.3; // 30% interval
    if (eff === "trail") score += 0.25; // 25% interval
    if (eff === "animation") score += 0.25; // 25% interval
  });
  
  if(score > 1.0) score = 1.0;
  return Math.floor(min + (max - min) * score);
};

export default function ShopScreen() {
  const { setScreen, profile, updateProfile } = useGameStore();
  const [activeTab, setActiveTab] = useState<"upgrades" | "skins">("upgrades");

  const handleBuyUpgrade = async (id: keyof typeof profile.upgrades, basePrice: number) => {
    const currentLevel = profile.upgrades[id];
    const cost = Math.floor(basePrice * Math.pow(1.5, currentLevel - 1));

    if (profile.coins >= cost && currentLevel < 5) {
      await updateProfile({
        coins: profile.coins - cost,
        upgrades: { ...profile.upgrades, [id]: currentLevel + 1 },
      });
    }
  };

  const handleBuySkin = async (skin: SkinConfig) => {
    const cost = getDynamicPrice(skin);
    
    if (profile.coins >= cost && !profile.unlockedSkins.includes(skin.id)) {
      await updateProfile({
        coins: profile.coins - cost,
        unlockedSkins: [...profile.unlockedSkins, skin.id],
      });
    }
  };

  const handleEquipSkin = async (skinId: string) => {
    if (profile.unlockedSkins.includes(skinId)) {
      await updateProfile({ equippedSkin: skinId });
    }
  };

  return (
    <div className="w-full h-full flex flex-col p-6 pt-24 overflow-hidden">
      <div className="flex items-center justify-between mb-6 shrink-0">
        <button
          onClick={() => setScreen("menu")}
          className="w-12 h-12 glass rounded-full flex items-center justify-center text-white"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <h2 className="text-3xl font-black uppercase tracking-[0.2em] text-transparent bg-clip-text bg-gradient-to-r from-[#00d2ff] to-[#00ffaa] flex items-center gap-3">
          <ShoppingCart className="w-8 h-8 text-[#00ffaa]" />
          Loja
        </h2>
      </div>

      <div className="flex gap-2 p-1 bg-black/40 rounded-2xl mb-4 shrink-0">
        <button 
          className={`flex-1 py-3 text-sm font-bold tracking-widest uppercase transition-all rounded-xl ${activeTab === 'upgrades' ? 'bg-gradient-to-r from-[#00d2ff] to-[#0077be] text-white shadow-[0_0_15px_rgba(0,210,255,0.4)]' : 'text-white/50 hover:bg-white/5'}`}
          onClick={() => setActiveTab("upgrades")}
        >
          Melhorias
        </button>
        <button 
          className={`flex-1 py-3 text-sm font-bold tracking-widest uppercase transition-all rounded-xl ${activeTab === 'skins' ? 'bg-gradient-to-r from-[#c084fc] to-[#6b21a8] text-white shadow-[0_0_15px_rgba(192,132,252,0.4)]' : 'text-white/50 hover:bg-white/5'}`}
          onClick={() => setActiveTab("skins")}
        >
          Skins
        </button>
      </div>

      <div className="flex justify-between items-center bg-black/30 p-4 rounded-xl border border-white/10 mb-4 shrink-0">
        <span className="text-[#9aaec2] font-semibold uppercase tracking-wider text-sm">
          Seu Saldo
        </span>
        <span className="text-2xl font-black text-yellow-400 drop-shadow-[0_0_10px_rgba(255,215,0,0.6)] flex items-center gap-2">
          <Coins className="w-6 h-6" />
          {profile.coins}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto pb-10 pr-2 custom-scrollbar">
        <AnimatePresence mode="wait">
          {activeTab === "upgrades" ? (
            <motion.div key="upgrades" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="flex flex-col gap-4">
              {UPGRADES.map((upg) => {
                const currentLevel = profile.upgrades[upg.id];
                const isMax = currentLevel >= 5;
                const cost = Math.floor(upg.basePrice * Math.pow(1.5, currentLevel - 1));
                const canAfford = profile.coins >= cost;

                return (
                  <div key={upg.id} className={`flex flex-col p-4 rounded-[1.5rem] bg-gradient-to-br from-white/5 to-white/5 border border-white/10 shadow-lg ${upg.glow}`}>
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center bg-black/40 border border-white/5 ${upg.color}`}>
                          <upg.icon className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="font-bold text-white uppercase text-sm tracking-wide">{upg.name}</h4>
                          <p className="text-xs text-[#9aaec2]">Nível {currentLevel}/5</p>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mb-4">
                      {[1, 2, 3, 4, 5].map((lv) => (
                        <div key={lv} className={`flex-1 h-1.5 rounded-full ${lv <= currentLevel ? "bg-[#00d2ff] shadow-[0_0_8px_rgba(0,210,255,0.8)]" : "bg-black/50 inset-shadow-sm"}`} />
                      ))}
                    </div>
                    <Button
                      variant={isMax ? "secondary" : canAfford ? "primary" : "secondary"}
                      className="py-2.5 text-sm"
                      disabled={isMax || !canAfford}
                      onClick={() => handleBuyUpgrade(upg.id, upg.basePrice)}
                    >
                      {isMax ? "MAX" : <><Coins className="w-4 h-4" /> {cost}</>}
                    </Button>
                  </div>
                );
              })}
            </motion.div>
          ) : (
            <motion.div key="skins" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="flex flex-col gap-4">
              {SKINS.map((skin) => {
                const cost = getDynamicPrice(skin);
                const isUnlocked = profile.unlockedSkins.includes(skin.id);
                const isEquipped = profile.equippedSkin === skin.id;
                const canAfford = profile.coins >= cost;

                let rarityColor = "text-gray-300";
                if(skin.rarity === "Incomum") rarityColor = "text-[#00ffaa]";
                if(skin.rarity === "Rara") rarityColor = "text-[#facc15]";
                if(skin.rarity === "Lendária") rarityColor = "text-[#ef4444]";

                return (
                  <div key={skin.id} className="flex flex-col p-4 rounded-[1.5rem] bg-gradient-to-br from-white/5 to-white/5 border border-white/10 shadow-lg relative overflow-hidden">
                    {/* Background glow based on primary color */}
                    <div className="absolute top-0 right-0 w-32 h-32 rounded-full blur-[60px] opacity-20 pointer-events-none" style={{ backgroundColor: skin.previewColors[0] }} />

                    <div className="flex flex-col gap-3">
                      <div className="flex justify-between items-start">
                        <div className="flex gap-4 items-center">
                          <div className="w-16 h-16 rounded-xl border border-white/20 flex flex-col items-center justify-center relative shadow-inner overflow-hidden bg-black/60">
                             {!isUnlocked && <div className="absolute inset-0 bg-black/50 z-10" />}
                             <div 
                               className="w-0 h-0 border-l-[12px] border-l-transparent border-r-[12px] border-r-transparent border-b-[24px]"
                               style={{ borderBottomColor: skin.previewColors[0] }}
                             />
                             <div className="w-2 h-2 mt-1 rounded-sm" style={{ backgroundColor: '#ff6600' }} />
                          </div>
                          <div>
                            <h4 className="font-bold text-white uppercase text-base tracking-wide flex items-center gap-2">
                              {skin.name}
                              {isEquipped && <CheckCircle2 className="w-4 h-4 text-[#00ffaa]" />}
                            </h4>
                            <p className={`text-xs font-bold uppercase tracking-widest flex items-center gap-1 ${rarityColor}`}>
                              {skin.rarity === "Lendária" && <Sparkles className="w-3 h-3" />}
                              {skin.rarity}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Effects List */}
                      <div className="flex flex-wrap gap-2 mb-2 mt-1">
                        {skin.effects.length === 0 && <span className="text-[10px] uppercase font-mono tracking-widest text-white/30 px-2 py-1 rounded-md bg-black/40 border border-white/5">Nenhum efeito especial</span>}
                        {skin.effects.map(eff => (
                          <span key={eff} className="text-[10px] uppercase font-mono tracking-widest text-[#c084fc] px-2 py-1 rounded-md bg-[#c084fc]/10 border border-[#c084fc]/20 flex items-center gap-1">
                             <Palette className="w-3 h-3" /> {eff}
                          </span>
                        ))}
                      </div>

                      {isUnlocked ? (
                         <Button
                          variant={isEquipped ? "secondary" : "primary"}
                          className="py-2.5 text-sm"
                          onClick={() => handleEquipSkin(skin.id)}
                        >
                          {isEquipped ? "Equipado" : "Equipar"}
                        </Button>
                      ) : (
                        <Button
                          variant={canAfford ? "primary" : "secondary"}
                          className="py-2.5 text-sm"
                          disabled={!canAfford}
                          onClick={() => handleBuySkin(skin)}
                        >
                          {canAfford ? (
                            <>Desbloquear por <Coins className="w-4 h-4" /> {cost}</>
                          ) : (
                            <>Faltam {cost - profile.coins} <Coins className="w-4 h-4 text-yellow-500" /></>
                          )}
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
