"use client";

import { useState } from "react";
import { useGameStore } from "@/lib/store";
import Button from "@/components/ui/Button";
import ShipPreview from "@/components/ui/ShipPreview";
import { SKINS_CONFIG, getDynamicPrice, SkinConfig } from "@/lib/skins";
import { DRONES_CONFIG, DroneConfig } from "@/lib/drones";
import { SHIPS_CONFIG, ShipConfig as GameShipConfig } from "@/lib/ships";
import { MILESTONES_REWARDS, calculateXP, calculateLevel } from "@/lib/milestones";
import { motion, AnimatePresence } from "motion/react";
import {
  ShoppingCart,
  X,
  Zap,
  Shield,
  Heart,
  Coins,
  ArrowUpCircle,
  Palette,
  CheckCircle2,
  Sparkles,
  Trophy,
  FastForward,
  Sword,
  Bot,
  Target,
  Rocket,
  Lock,
  ChevronRight,
  Star
} from "lucide-react";

const WEAPONS = [
  {
    id: "laser_basic",
    name: "Laser Padrão",
    desc: "Disparo linear clássico com cadência equilibrada.",
    icon: Zap,
    cost: 0,
    color: "text-blue-400"
  },
  {
    id: "triple_shot",
    name: "Tiro Triplo",
    desc: "Dispara 3 lasers em leque, cobrindo maior área.",
    icon: Sword,
    cost: 5000,
    color: "text-[#00ffaa]"
  },
  {
    id: "plasma_cannon",
    name: "Canhão de Plasma",
    desc: "Disparo lento mas massivo. Maior área de impacto.",
    icon: Target,
    cost: 8000,
    color: "text-purple-400"
  },
  {
    id: "pulsor",
    name: "Pulsor Especial",
    desc: "Tiro duplo paralelo. Recompensa de Nível 10.",
    icon: Zap,
    cost: 0,
    isMilestone: true,
    levelRequired: 10,
    color: "text-cyan-400"
  },
  {
    id: "fusion_v2",
    name: "Laser de Fusão",
    desc: "Raio que atravessa múltiplos inimigos (Piercing). Recompensa de Nível 20.",
    icon: Sword,
    cost: 0,
    isMilestone: true,
    levelRequired: 20,
    color: "text-red-500"
  },
  {
    id: "quantum_v2",
    name: "Canhão Quântico",
    desc: "3 tiros em leque (V-Shape). Recompensa de Nível 30.",
    icon: Zap,
    cost: 0,
    isMilestone: true,
    levelRequired: 30,
    color: "text-yellow-400"
  },
  {
    id: "vacuum_v2",
    name: "Raio do Vácuo",
    desc: "Explosão em área (AOE) no impacto. Recompensa de Nível 40.",
    icon: Target,
    cost: 0,
    isMilestone: true,
    levelRequired: 40,
    color: "text-purple-500"
  },
  {
    id: "vortex_v2",
    name: "Canhão Vórtice",
    desc: "Projéteis que perseguem inimigos (Homing). Recompensa de Nível 50.",
    icon: Bot,
    cost: 0,
    isMilestone: true,
    levelRequired: 50,
    color: "text-indigo-400"
  },
  {
    id: "stellar_v2",
    name: "Disparo Estelar",
    desc: "Tiros que rebatem nas bordas (Ricochete). Recompensa de Nível 60.",
    icon: Star,
    cost: 0,
    isMilestone: true,
    levelRequired: 60,
    color: "text-[#00ffaa]"
  },
  {
    id: "antimatter_v2",
    name: "Tiro de Antimatéria",
    desc: "Reduz drasticamente a velocidade dos inimigos. Recompensa de Nível 70.",
    icon: Zap,
    cost: 0,
    isMilestone: true,
    levelRequired: 70,
    color: "text-[#c084fc]"
  },
  {
    id: "neutron_v2",
    name: "Mega Tiro de Nêutrons",
    desc: "Projétil gigante de alto impacto. Recompensa de Nível 80.",
    icon: Target,
    cost: 0,
    isMilestone: true,
    levelRequired: 80,
    color: "text-blue-600"
  },
  {
    id: "singularity_v2",
    name: "Singularidade",
    desc: "Dano pula entre inimigos próximos (Chain). Recompensa de Nível 90.",
    icon: Sparkles,
    cost: 0,
    isMilestone: true,
    levelRequired: 90,
    color: "text-black"
  },
  {
    id: "omega_v2",
    name: "Protocolo Omega",
    desc: "Disparo especial que limpa a tela de inimigos. Recompensa de Nível 100.",
    icon: Trophy,
    cost: 0,
    isMilestone: true,
    levelRequired: 100,
    color: "text-[#00ffaa]"
  }
];

// Updated upgrades 3.0
const UPGRADES = [
  { 
    id: "velocidadeTiro", 
    name: "Velocidade de Disparo", 
    desc: "Aumenta a velocidade com que o projétil atravessa a tela.",
    icon: FastForward, 
    color: "text-[#00d2ff]", 
    glow: "shadow-[#00d2ff]/20", 
    basePrice: 100 
  },
  { 
    id: "cadenciaTiro", 
    name: "Cadência de Tiro", 
    desc: "Reduz o tempo de espera entre um tiro e outro (atira mais rápido).",
    icon: Zap, 
    color: "text-yellow-400", 
    glow: "shadow-yellow-400/20", 
    basePrice: 100 
  },
  { 
    id: "duracaoEscudo", 
    name: "Duração de Escudo", 
    desc: "O escudo hexagonal permanece ativo por mais tempo.",
    icon: Shield, 
    color: "text-[#00ffaa]", 
    glow: "shadow-[#00ffaa]/20", 
    basePrice: 100 
  },
  { 
    id: "multiplicador", 
    name: "Multiplicador de Ganhos", 
    desc: "Aumenta a taxa de pontos e moedas recebidos durante o jogo.",
    icon: Coins, 
    color: "text-[#c084fc]", 
    glow: "shadow-[#c084fc]/20", 
    basePrice: 100 
  },
  { 
    id: "vidasExtras", 
    name: "Vidas Extras (🪐)", 
    desc: "Aumenta a quantidade máxima de vidas (planetas) que você pode ter.",
    icon: Heart, 
    color: "text-red-400", 
    glow: "shadow-red-400/20", 
    basePrice: 100 
  },
] as const;

const CONSUMABLES = [
  {
    id: "escudo_manual",
    name: "Carga de Escudo",
    desc: "Ativa um escudo protetor por 5 segundos. Tecla [1]",
    icon: Shield,
    cost: 5000,
    color: "text-blue-400"
  },
  {
    id: "bomba_limpeza",
    name: "Carga de Bomba",
    desc: "Limpa todos os meteoros da tela instantaneamente. Tecla [2]",
    icon: Target,
    cost: 7000,
    color: "text-red-400"
  },
  {
    id: "super_tiro",
    name: "Carga de Super Tiro",
    desc: "Triplica sua cadência e dano por 8 segundos. Tecla [3]",
    icon: Zap,
    cost: 10000,
    color: "text-yellow-400"
  }
] as const;

export default function ShopScreen() {
  const { setScreen, profile, updateProfile, purchaseUpgrade, purchaseSkin, purchaseWeapon, purchaseDrone, equipDrone, purchaseInventoryItem, purchaseShip, equipShip } = useGameStore();
  const [activeTab, setActiveTab] = useState<"upgrades" | "skins" | "mastery" | "weapons" | "drones" | "consumables" | "garage" | "levels">("garage");

  // Calculate currentXP and level for display
  const totalXP = calculateXP(profile.enemiesKilled || 0, (profile.playedMatches || profile.totalGames || 0));
  const currentLevel = calculateLevel(totalXP);

  const handleBuyUpgrade = async (id: keyof typeof profile.upgrades, basePrice: number) => {
    if (!profile) return;
    const currentLevel = profile.upgrades?.[id] || 1;
    const cost = Math.floor(basePrice * Math.pow(1.55, currentLevel - 1));

    if ((profile?.balance || 0) >= cost && currentLevel < 15) {
      try {
        await purchaseUpgrade(id, cost);
      } catch (error) {
        console.error("Falha ao comprar melhoria:", error);
      }
    }
  };

  const handleBuyConsumable = async (id: keyof PlayerProfile['inventory'], cost: number) => {
    if ((profile?.balance || 0) >= cost) {
      try {
        await purchaseInventoryItem(id, cost);
      } catch (error) {
        console.error("Falha ao comprar consumível:", error);
      }
    }
  };

  const handleBuySkin = async (skin: SkinConfig) => {
    const cost = getDynamicPrice(skin);
    
    if ((profile?.balance || 0) >= cost && !profile?.unlockedSkins?.includes(skin.id)) {
      try {
        await purchaseSkin(skin.id, cost);
      } catch (error) {
        console.error("Falha ao comprar skin:", error);
      }
    }
  };

  const handleEquipSkin = async (skinId: string) => {
    if (profile.unlockedSkins.includes(skinId)) {
      try {
        await updateProfile({ equippedSkin: skinId });
      } catch (error) {
        console.error("Falha ao equipar skin:", error);
      }
    }
  };

  const handleEquipWeapon = async (weaponId: string) => {
    if (profile.unlockedWeapons.includes(weaponId)) {
      try {
        await updateProfile({ equippedWeapon: weaponId });
      } catch (error) {
        console.error("Falha ao equipar arma:", error);
      }
    }
  };

  const handleBuyWeapon = async (weaponId: string, cost: number) => {
    if ((profile?.balance || 0) >= cost && !profile?.unlockedWeapons?.includes(weaponId)) {
      try {
        await purchaseWeapon(weaponId, cost);
      } catch (error) {
        console.error("Falha ao comprar arma:", error);
      }
    }
  };

  const handleBuyDrone = async (droneId: string, cost: number) => {
    if ((profile?.balance || 0) >= cost && !(profile?.unlockedDrones || []).includes(droneId)) {
      try {
        await purchaseDrone(droneId, cost);
      } catch (error) {
        console.error("Falha ao comprar drone:", error);
      }
    }
  };

  const handleEquipDrone = async (droneId: string | null) => {
    try {
      // If already equipped, unequip
      if (profile.equippedDrone === droneId) {
        await equipDrone(null);
      } else if (!droneId || (profile.unlockedDrones || []).includes(droneId)) {
        await equipDrone(droneId);
      }
    } catch (error) {
      console.error("Falha ao equipar drone:", error);
    }
  };

  const handleBuyShip = async (shipId: string, cost: number) => {
    if ((profile?.balance || 0) >= cost && !(profile?.unlockedShips || []).includes(shipId)) {
      try {
        await purchaseShip(shipId, cost);
      } catch (error) {
        console.error("Falha ao comprar nave:", error);
      }
    }
  };

  const handleEquipShip = async (shipId: string) => {
    try {
      if ((profile.unlockedShips || []).includes(shipId)) {
        await equipShip(shipId);
      }
    } catch (error) {
      console.error("Falha ao equipar nave:", error);
    }
  };

  const renderSkinCard = (skin: SkinConfig, isMasteryTab: boolean) => {
    const cost = getDynamicPrice(skin);
    const isUnlocked = profile?.unlockedSkins?.includes(skin.id);
    const isEquipped = profile?.equippedSkin === skin.id;
    
    let rarityColor = "text-gray-300";
    if(skin.rarity === "Incomum") rarityColor = "text-[#00ffaa]";
    if(skin.rarity === "Rara") rarityColor = "text-[#facc15]";
    if(skin.rarity === "Super Rara") rarityColor = "text-[#3b82f6]";
    if(skin.rarity === "Lendária") rarityColor = "text-[#ef4444]";
    if(skin.rarity === "Ultra Lendária") rarityColor = "text-[#c084fc]";

    // Mastery specific checks
    const reqScore = skin.masteryPoints || 0;
    const meetsMastery = (profile?.highScore || 0) >= reqScore;

    const actuallyUnlocked = isMasteryTab ? meetsMastery : isUnlocked;
    const canAfford = isMasteryTab ? meetsMastery : (profile?.balance || 0) >= cost;

    return (
      <div key={skin.id} className="flex flex-col p-4 rounded-[1.5rem] bg-gradient-to-br from-white/5 to-white/5 border border-white/10 shadow-lg relative overflow-hidden">
        {/* Background glow based on primary color */}
        <div className="absolute top-0 right-0 w-32 h-32 rounded-full blur-[60px] opacity-20 pointer-events-none" style={{ backgroundColor: skin.colors.main }} />

        <div className="flex flex-col gap-3">
          <div className="flex justify-between items-start">
            <div className="flex gap-4 items-center w-full">
              <div className="w-20 h-20 shrink-0 rounded-xl border border-white/20 flex flex-col items-center justify-center relative shadow-inner overflow-hidden bg-black/60">
                 {!actuallyUnlocked && <div className="absolute inset-0 bg-black/60 z-10 backdrop-blur-sm" />}
                 <ShipPreview skin={skin} className="w-14 h-14" />
              </div>
              <div className="flex-1">
                <h4 className="font-bold text-white uppercase text-sm sm:text-base tracking-wide flex items-center gap-2">
                  {skin.name}
                  {isEquipped && <CheckCircle2 className="w-4 h-4 text-[#00ffaa]" />}
                </h4>
                <p className={`text-[10px] sm:text-xs font-bold uppercase tracking-widest flex items-center gap-1 ${rarityColor} mb-1`}>
                  {(skin.rarity === "Lendária" || skin.rarity === "Ultra Lendária") && <Sparkles className="w-3 h-3" />}
                  {skin.rarity}
                </p>
                <p className="text-[10px] text-white/50 leading-tight">
                  {skin.desc}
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

          {actuallyUnlocked ? (
             <Button
              variant={isEquipped ? "secondary" : "primary"}
              className="py-2.5 text-sm w-full"
              onClick={() => handleEquipSkin(skin.id)}
            >
              {isEquipped ? "Equipado" : "Equipar"}
            </Button>
          ) : (
            isMasteryTab ? (
              <Button
                variant="secondary"
                className="py-2.5 text-sm w-full opacity-50"
                disabled
              >
                Bloqueado (Faltam {reqScore - profile.highScore} pts)
              </Button>
            ) : (
              <Button
                variant={canAfford ? "primary" : "secondary"}
                className="py-2.5 text-sm w-full"
                disabled={!canAfford}
                onClick={() => handleBuySkin(skin)}
              >
                {canAfford ? (
                  <>Desbloquear por <Coins className="w-4 h-4 ml-1" /> {cost}</>
                ) : (
                  <>Faltam {cost - (profile?.balance || 0)} <Coins className="w-4 h-4 text-yellow-500 ml-1" /></>
                )}
              </Button>
            )
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="w-full h-full flex flex-col p-6 pt-24 overflow-hidden">
      <div className="flex items-center justify-between mb-6 shrink-0">
        <button
          onClick={() => setScreen("menu")}
          className="w-12 h-12 glass rounded-full flex items-center justify-center text-white pointer-events-auto relative z-[150]"
        >
          <X className="w-6 h-6" />
        </button>
        <h2 className="text-3xl font-black uppercase tracking-[0.2em] text-transparent bg-clip-text bg-gradient-to-r from-[#00d2ff] to-[#00ffaa] flex items-center gap-3">
          <ShoppingCart className="w-8 h-8 text-[#00ffaa]" />
          Loja
        </h2>
      </div>

      <div className="flex gap-2 p-1 bg-black/40 rounded-2xl mb-4 shrink-0 overflow-x-auto custom-scrollbar">
        <button 
          className={`px-4 py-3 text-xs md:text-sm font-bold tracking-widest uppercase transition-all rounded-xl whitespace-nowrap ${activeTab === 'garage' ? 'bg-gradient-to-r from-cyan-400 to-blue-600 text-white shadow-[0_0_15px_rgba(34,211,238,0.4)]' : 'text-white/50 hover:bg-white/5'}`}
          onClick={() => setActiveTab("garage")}
        >
          Garagem
        </button>
        <button 
          className={`px-4 py-3 text-xs md:text-sm font-bold tracking-widest uppercase transition-all rounded-xl whitespace-nowrap ${activeTab === 'upgrades' ? 'bg-gradient-to-r from-[#00d2ff] to-[#0077be] text-white shadow-[0_0_15px_rgba(0,210,255,0.4)]' : 'text-white/50 hover:bg-white/5'}`}
          onClick={() => setActiveTab("upgrades")}
        >
          Melhorias
        </button>
        <button 
          className={`px-4 py-3 text-xs md:text-sm font-bold tracking-widest uppercase transition-all rounded-xl whitespace-nowrap ${activeTab === 'skins' ? 'bg-gradient-to-r from-[#c084fc] to-[#6b21a8] text-white shadow-[0_0_15px_rgba(192,132,252,0.4)]' : 'text-white/50 hover:bg-white/5'}`}
          onClick={() => setActiveTab("skins")}
        >
          Skins
        </button>
        <button 
          className={`px-4 py-3 text-xs md:text-sm font-bold tracking-widest uppercase transition-all rounded-xl whitespace-nowrap ${activeTab === 'weapons' ? 'bg-gradient-to-r from-red-500 to-orange-600 text-white shadow-[0_0_15px_rgba(239,68,68,0.4)]' : 'text-white/50 hover:bg-white/5'}`}
          onClick={() => setActiveTab("weapons")}
        >
          Armas
        </button>
        <button 
          className={`px-4 py-3 text-xs md:text-sm font-bold tracking-widest uppercase transition-all rounded-xl whitespace-nowrap ${activeTab === 'drones' ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-[0_0_15px_rgba(99,102,241,0.4)]' : 'text-white/50 hover:bg-white/5'}`}
          onClick={() => setActiveTab("drones")}
        >
          Drones
        </button>
        <button 
          className={`px-4 py-3 text-xs md:text-sm font-bold tracking-widest uppercase transition-all rounded-xl whitespace-nowrap ${activeTab === 'consumables' ? 'bg-gradient-to-r from-orange-400 to-red-600 text-white shadow-[0_0_15px_rgba(251,146,60,0.4)]' : 'text-white/50 hover:bg-white/5'}`}
          onClick={() => setActiveTab("consumables")}
        >
          Consumíveis
        </button>
        <button 
          className={`px-4 py-3 text-xs md:text-sm font-bold tracking-widest uppercase transition-all rounded-xl whitespace-nowrap flex items-center gap-2 ${activeTab === 'levels' ? 'bg-gradient-to-r from-[#00ffaa] to-[#00d2ff] text-white shadow-[0_0_15px_rgba(0,255,170,0.4)]' : 'text-white/50 hover:bg-white/5'}`}
          onClick={() => setActiveTab("levels")}
        >
          <Star className="w-4 h-4" /> Níveis
        </button>
        <button 
          className={`px-4 py-3 text-xs md:text-sm font-bold tracking-widest uppercase transition-all rounded-xl whitespace-nowrap flex items-center gap-2 ${activeTab === 'mastery' ? 'bg-gradient-to-r from-[#facc15] to-[#ca8a04] text-white shadow-[0_0_15px_rgba(250,204,21,0.4)]' : 'text-white/50 hover:bg-white/5'}`}
          onClick={() => setActiveTab("mastery")}
        >
          <Trophy className="w-4 h-4" /> Mestria
        </button>
      </div>

      <div className="flex justify-between items-center bg-black/30 p-4 rounded-xl border border-white/10 mb-4 shrink-0">
        <span className="text-[#9aaec2] font-semibold uppercase tracking-wider text-sm flex gap-2 items-center">
          Seu Saldo / Recorde
        </span>
        <div className="flex items-center gap-4">
          <span className="text-xl font-black text-yellow-400 drop-shadow-[0_0_10px_rgba(255,215,0,0.6)] flex items-center gap-2">
            <Coins className="w-5 h-5" />
            {Number(profile?.balance || 0)}
          </span>
          <span className="text-xl font-black text-[#00d2ff] drop-shadow-[0_0_10px_rgba(0,210,255,0.6)] flex items-center gap-2">
            <Trophy className="w-5 h-5" />
            {Number(profile?.highScore || 0)}
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pb-10 pr-2 custom-scrollbar">
        <AnimatePresence mode="wait">
          {activeTab === "garage" && (
            <motion.div key="garage" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="flex flex-col gap-4">
              {SHIPS_CONFIG.map((ship) => {
                const isOwned = (profile?.unlockedShips || []).includes(ship.id);
                const isEquipped = profile?.equippedShip === ship.id;
                const canAfford = (profile?.balance || 0) >= ship.cost;

                return (
                  <div key={ship.id} className={`flex flex-col p-5 rounded-[1.8rem] bg-gradient-to-br from-white/5 to-white/5 border border-white/10 shadow-lg relative overflow-hidden ${isEquipped ? "ring-2 ring-cyan-400/50" : ""}`}>
                    {/* Ship Identity */}
                    <div className="flex gap-4 items-center mb-4 relative z-10">
                      <div className="w-20 h-20 bg-black/60 rounded-2xl border border-white/10 flex items-center justify-center p-2 relative">
                        <div className="absolute inset-0 bg-gradient-to-t from-cyan-500/10 to-transparent opacity-50" />
                        {/* Placeholder ship representation or real preview if possible */}
                        <Rocket className={`w-10 h-10 ${isOwned ? "text-white" : "text-white/20"}`} style={{ color: ship.trailColor }} />
                      </div>
                      <div className="flex-1">
                        <h4 className="text-lg font-black text-white tracking-widest uppercase">{ship.name}</h4>
                        <p className="text-[10px] text-white/50 leading-tight pr-4">{ship.description}</p>
                      </div>
                      {isEquipped && (
                        <div className="bg-cyan-500/20 text-cyan-400 text-[10px] font-black px-3 py-1 rounded-full border border-cyan-400/30 tracking-widest">
                          EQUIPADO
                        </div>
                      )}
                    </div>

                    {/* Status Bars */}
                    <div className="grid grid-cols-1 gap-2 mb-6">
                      {[
                        { label: "Velocidade", value: ship.stats.speed, color: "bg-cyan-400" },
                        { label: "Ataque", value: ship.stats.attack, color: "bg-red-500" },
                        { label: "Defesa", value: ship.stats.defense, color: "bg-emerald-400" },
                      ].map((stat) => (
                        <div key={stat.label} className="flex flex-col gap-1">
                          <div className="flex justify-between items-center px-1">
                            <span className="text-[9px] uppercase font-bold text-white/40 tracking-widest">{stat.label}</span>
                            <span className="text-[10px] font-black text-white/70">{stat.value}/10</span>
                          </div>
                          <div className="h-1.5 w-full bg-black/40 rounded-full overflow-hidden border border-white/5">
                            <motion.div 
                               initial={{ width: 0 }}
                               animate={{ width: `${(stat.value / 10) * 100}%` }}
                               transition={{ duration: 1, ease: "easeOut" }}
                               className={`h-full ${stat.color} shadow-[0_0_8px_rgba(255,255,255,0.2)]`}
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Action Button */}
                    {isOwned ? (
                      <Button
                        variant={isEquipped ? "secondary" : "primary"}
                        className="w-full py-3 font-black tracking-widest text-xs"
                        onClick={() => handleEquipShip(ship.id)}
                        disabled={isEquipped}
                      >
                        {isEquipped ? "PRONTO PARA O VOO" : "EQUIPAR NAVE"}
                      </Button>
                    ) : (
                      <Button
                        variant={canAfford ? "primary" : "secondary"}
                        className="w-full py-3 font-black tracking-widest text-xs flex items-center justify-center gap-3"
                        disabled={!canAfford}
                        onClick={() => handleBuyShip(ship.id, ship.cost)}
                      >
                        {canAfford ? (
                          <>ADQUIRIR POR <Coins className="w-5 h-5" /> {ship.cost.toLocaleString()}</>
                        ) : (
                          <>FALTAM { (ship.cost - (profile?.balance || 0)).toLocaleString() } <Coins className="w-4 h-4 text-yellow-500" /></>
                        )}
                      </Button>
                    )}
                  </div>
                );
              })}
            </motion.div>
          )}

          {activeTab === "upgrades" && (
            <motion.div key="upgrades" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="flex flex-col gap-4">
              {UPGRADES.map((upg) => {
                const currentLevel = profile?.upgrades?.[upg.id] || 1;
                const isMax = currentLevel >= 15;
                const cost = Math.floor(upg.basePrice * Math.pow(1.55, currentLevel - 1));
                const canAfford = (profile?.balance || 0) >= cost;

                return (
                  <div key={upg.id} className={`flex flex-col p-4 rounded-[1.5rem] bg-gradient-to-br from-white/5 to-white/5 border border-white/10 shadow-lg ${upg.glow}`}>
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex items-center gap-3">
                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center bg-black/40 border border-white/10 ${upg.color}`}>
                          <upg.icon className="w-6 h-6" />
                        </div>
                        <div>
                          <h4 className="font-bold text-white uppercase text-[11px] sm:text-xs tracking-wider">{upg.name}</h4>
                          <p className="text-[10px] text-[#9aaec2] leading-tight mt-0.5">{upg.desc}</p>
                        </div>
                      </div>
                      <div className="text-right">
                         <span className="text-[10px] text-white/50 font-bold block">NÍVEL</span>
                         <span className="text-sm font-black text-[#00d2ff]">{currentLevel}/15</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 mb-4 flex-wrap">
                      {Array.from({ length: 15 }, (_, i) => i + 1).map((lv) => (
                        <div key={lv} className={`h-1.5 rounded-full mb-1 ${lv <= currentLevel ? "w-3 bg-[#00d2ff] shadow-[0_0_8px_rgba(0,210,255,0.8)]" : "w-2 bg-black/50 inset-shadow-sm"}`} />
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
          )}

          {activeTab === "skins" && (
            <motion.div key="skins" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="flex flex-col gap-8">
              {(["Comum", "Incomum", "Rara", "Super Rara", "Lendária", "Ultra Lendária"] as const).map(rarity => {
                const skins = SKINS_CONFIG.filter(s => !s.isMastery && s.rarity === rarity);
                if (skins.length === 0) return null;
                return (
                  <div key={rarity} className="flex flex-col gap-4">
                    <h3 className="text-[10px] font-black uppercase tracking-[0.4em] text-white/30 border-l-2 border-white/10 pl-4 py-1">
                       {rarity}
                    </h3>
                    <div className="flex flex-col gap-4">
                      {skins.map((skin) => renderSkinCard(skin, false))}
                    </div>
                  </div>
                );
              })}
            </motion.div>
          )}

          {activeTab === "weapons" && (
            <motion.div key="weapons" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="flex flex-col gap-4">
              {WEAPONS.filter(w => !w.isMilestone).map(w => {
                 const isOwned = profile?.unlockedWeapons?.includes(w.id);
                 const isEquipped = profile?.equippedWeapon === w.id;
                 const canAfford = (profile?.balance || 0) >= w.cost;

                 return (
                    <div key={w.id} className="flex flex-col p-4 rounded-[1.5rem] bg-gradient-to-br from-white/5 to-white/5 border border-white/10 shadow-lg">
                       <div className="flex justify-between items-start mb-3">
                          <div className="flex items-center gap-3">
                             <div className={`w-12 h-12 rounded-2xl flex items-center justify-center bg-black/40 border border-white/10 ${w.color}`}>
                                <w.icon className="w-6 h-6" />
                             </div>
                             <div>
                                <h4 className="font-bold text-white uppercase text-sm tracking-wider">{w.name}</h4>
                                <p className="text-[10px] text-[#9aaec2] leading-tight mt-0.5">{w.desc}</p>
                             </div>
                          </div>
                       </div>
                       
                       {isOwned ? (
                          <Button
                             variant={isEquipped ? "secondary" : "primary"}
                             className="py-2.5 text-sm"
                             onClick={() => handleEquipWeapon(w.id)}
                          >
                             {isEquipped ? "EQUIPADO" : "EQUIPAR"}
                          </Button>
                       ) : (
                          <Button
                             variant={canAfford ? "primary" : "secondary"}
                             className="py-2.5 text-sm"
                             disabled={!canAfford}
                             onClick={() => handleBuyWeapon(w.id, w.cost)}
                          >
                             {canAfford ? (
                                <>COMPRAR POR <Coins className="w-4 h-4 ml-2" /> {w.cost}</>
                             ) : (
                                <>FALTAM {w.cost - (profile?.balance || 0)} <Coins className="w-4 h-4 text-yellow-500 ml-2" /></>
                             )}
                          </Button>
                       )}
                    </div>
                 );
              })}
            </motion.div>
          )}

          {activeTab === "drones" && (
            <motion.div key="drones" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="flex flex-col gap-4">
              {DRONES_CONFIG.map(drone => {
                 const isOwned = (profile?.unlockedDrones || []).includes(drone.id);
                 const isEquipped = profile?.equippedDrone === drone.id;
                 const canAfford = (profile?.balance || 0) >= drone.cost;

                 return (
                    <div key={drone.id} className="flex flex-col p-4 rounded-[1.5rem] bg-gradient-to-br from-white/5 to-white/5 border border-white/10 shadow-lg relative overflow-hidden">
                       <div className="absolute top-0 right-0 w-24 h-24 rounded-full blur-[40px] opacity-20 pointer-events-none" style={{ backgroundColor: drone.color }} />
                       <div className="flex justify-between items-start mb-3">
                          <div className="flex items-center gap-3">
                             <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-black/40 border border-white/10" style={{ color: drone.color }}>
                                <Bot className="w-6 h-6" />
                             </div>
                             <div>
                                <h4 className="font-bold text-white uppercase text-sm tracking-wider">{drone.name}</h4>
                                <p className="text-[10px] text-[#9aaec2] leading-tight mt-0.5">{drone.description}</p>
                             </div>
                          </div>
                       </div>
                       
                       {isOwned ? (
                          <Button
                             variant={isEquipped ? "secondary" : "primary"}
                             className="py-2.5 text-sm"
                             onClick={() => handleEquipDrone(drone.id)}
                          >
                             {isEquipped ? "DESEQUIPAR" : "EQUIPAR"}
                          </Button>
                       ) : (
                          <Button
                             variant={canAfford ? "primary" : "secondary"}
                             className="py-2.5 text-sm"
                             disabled={!canAfford}
                             onClick={() => handleBuyDrone(drone.id, drone.cost)}
                          >
                             {canAfford ? (
                                <>COMPRAR POR <Coins className="w-4 h-4 ml-2" /> {drone.cost}</>
                             ) : (
                                <>FALTAM {drone.cost - (profile?.balance || 0)} <Coins className="w-4 h-4 text-yellow-500 ml-2" /></>
                             )}
                          </Button>
                       )}
                    </div>
                 );
              })}
            </motion.div>
          )}

          {activeTab === "consumables" && (
            <motion.div key="consumables" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="flex flex-col gap-4">
               {CONSUMABLES.map(item => {
                  const qty = (profile?.inventory as any)?.[item.id] || 0;
                  const canAfford = (profile?.balance || 0) >= item.cost;

                  return (
                     <div key={item.id} className="flex flex-col p-4 rounded-[1.5rem] bg-gradient-to-br from-white/5 to-white/5 border border-white/10 shadow-lg relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-24 h-24 rounded-full blur-[40px] opacity-10 pointer-events-none bg-orange-400" />
                        <div className="flex justify-between items-start mb-3">
                           <div className="flex items-center gap-3">
                              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center bg-black/40 border border-white/10 ${item.color}`}>
                                 <item.icon className="w-6 h-6" />
                              </div>
                              <div className="flex-1">
                                 <div className="flex items-center justify-between">
                                    <h4 className="font-bold text-white uppercase text-sm tracking-wider">{item.name}</h4>
                                    <div className="bg-black/60 px-2 py-0.5 rounded-lg border border-white/10">
                                       <span className="text-[10px] text-white/40 uppercase font-bold mr-1">Possui:</span>
                                       <span className="text-xs font-black text-[#00ffaa]">{qty}</span>
                                    </div>
                                 </div>
                                 <p className="text-[10px] text-[#9aaec2] leading-tight mt-0.5">{item.desc}</p>
                              </div>
                           </div>
                        </div>
                        
                        <Button
                           variant={canAfford ? "primary" : "secondary"}
                           className="py-2.5 text-sm"
                           disabled={!canAfford}
                           onClick={() => handleBuyConsumable(item.id as any, item.cost)}
                        >
                           {canAfford ? (
                              <>COMPRAR 1 POR <Coins className="w-4 h-4 ml-2" /> {item.cost}</>
                           ) : (
                              <>FALTAM {item.cost - (profile?.balance || 0)} <Coins className="w-4 h-4 text-yellow-500 ml-2" /></>
                           )}
                        </Button>
                     </div>
                  );
               })}
            </motion.div>
          )}

          {activeTab === "levels" && (
            <motion.div key="levels" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="flex flex-col gap-4">
              <div className="bg-[#00ffaa]/10 border border-[#00ffaa]/30 p-4 rounded-xl mb-2">
                 <p className="text-[#00ffaa] text-xs font-bold text-center tracking-widest uppercase">Trilha de Glória: Evolua seu nível de piloto para desbloquear estas recompensas lendárias.</p>
              </div>
              
              {/* Combine and show all milestone items */}
              {[
                ...SHIPS_CONFIG.filter(s => s.isMilestone).map(s => ({ ...s, category: "ship" as const })),
                ...WEAPONS.filter(w => w.isMilestone).map(w => ({ ...w, category: "weapon" as const })),
                ...SKINS_CONFIG.filter(s => s.isMilestone).map(s => ({ ...s, category: "skin" as const })),
                ...MILESTONES_REWARDS.filter(m => m.type === "trail_color" || m.type === "bullet_color").map(m => ({
                  id: m.itemId,
                  name: m.name,
                  levelRequired: m.level,
                  category: m.type as "trail_color" | "bullet_color",
                  desc: m.description,
                  value: m.value
                }))
              ].sort((a, b) => (a.levelRequired || 0) - (b.levelRequired || 0)).map((item) => {
                const isReached = currentLevel >= (item.levelRequired || 0);
                
                const isEquipped = item.category === "ship" ? profile.equippedShip === item.id :
                                   item.category === "weapon" ? profile.equippedWeapon === item.id :
                                   item.category === "skin" ? profile.equippedSkin === item.id :
                                   item.category === "trail_color" ? profile.equippedTrailColor === item.id :
                                   profile.equippedBulletColor === item.id;

                const Icon = item.category === "ship" ? Rocket : 
                            item.category === "weapon" ? Sword : 
                            item.category === "skin" ? Palette :
                            item.category === "trail_color" ? Zap : Target;

                const colorClass = item.category === "ship" ? "text-[#00d2ff]" : 
                                  item.category === "weapon" ? "text-orange-400" : 
                                  item.category === "skin" ? "text-[#c084fc]" :
                                  item.category === "trail_color" ? "text-[#00ffaa]" : "text-yellow-400";

                return (
                  <div key={`${item.category}-${item.id}`} className={`flex flex-col p-4 rounded-[1.5rem] bg-gradient-to-br from-white/5 to-white/5 border ${isReached ? "border-[#00ffaa]/30" : "border-white/5 opacity-60"} shadow-lg relative overflow-hidden`}>
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex items-center gap-3">
                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center bg-black/40 border border-white/10 ${isReached ? colorClass : "text-white/20"}`}>
                           {isReached ? <Icon className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
                        </div>
                        <div>
                           <div className="flex items-center gap-2">
                             <h4 className="font-bold text-white uppercase text-sm tracking-wider">{item.name}</h4>
                             <span className={`text-[10px] font-black px-2 py-0.5 rounded-md ${isReached ? "bg-[#00ffaa]/20 text-[#00ffaa]" : "bg-white/10 text-white/40"}`}>
                               Nível {item.levelRequired}
                             </span>
                           </div>
                           <p className="text-[10px] text-[#9aaec2] leading-tight mt-0.5">{(item as any).description || (item as any).desc}</p>
                        </div>
                      </div>
                    </div>

                    {isReached ? (
                       <Button
                         variant={isEquipped ? "secondary" : "primary"}
                         className="py-2.5 text-sm w-full"
                         onClick={async () => {
                           try {
                             if (item.category === "ship") {
                               await equipShip(item.id);
                             } else if (item.category === "weapon") {
                               await updateProfile({ equippedWeapon: item.id });
                             } else if (item.category === "skin") {
                               await updateProfile({ equippedSkin: item.id });
                             } else if (item.category === "trail_color") {
                               await updateProfile({ equippedTrailColor: item.id });
                             } else if (item.category === "bullet_color") {
                               await updateProfile({ equippedBulletColor: item.id });
                             }
                           } catch (error) {
                             console.error("Erro ao equipar item de recompensa:", error);
                           }
                         }}
                       >
                         {isEquipped ? "Equipado" : "Equipar"}
                       </Button>
                    ) : (
                       <Button
                         variant="secondary"
                         className="py-2.5 text-sm w-full"
                         disabled
                       >
                         Bloqueado (Alcance Nível {item.levelRequired})
                       </Button>
                    )}
                  </div>
                );
              })}
            </motion.div>
          )}

          {activeTab === "mastery" && (
            <motion.div key="mastery" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="flex flex-col gap-4">
              <div className="bg-[#facc15]/10 border border-[#facc15]/30 p-4 rounded-xl mb-2">
                 <p className="text-[#facc15] text-xs font-bold text-center tracking-widest uppercase">Forje sua lenda: Alcance novos recordes de pontuação para desbloquear estas skins exclusivas.</p>
              </div>
              {SKINS_CONFIG.filter(s => s.isMastery).map((skin) => renderSkinCard(skin, true))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
