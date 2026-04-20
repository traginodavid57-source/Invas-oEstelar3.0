export type Rarity = "Comum" | "Incomum" | "Rara" | "Super Rara" | "Lendária" | "Ultra Lendária";
export type Effect = "glow" | "particles" | "trail" | "animation" | "energyCore" | "neonPulse";

export interface SkinConfig {
  id: string;
  name: string;
  rarity: Rarity;
  effects: Effect[];
  colors: {
    main: string;
    sub: string;
    neon?: string;
    engine?: string;
  };
  desc: string;
  // Dynamic Pricing properties logic
  isMastery?: boolean;
  masteryPoints?: number;
}

export const SKINS_CONFIG: SkinConfig[] = [
  // COIN SKINS
  { 
    id: "basic", name: "Estelar Clássica", rarity: "Comum", 
    effects: [], 
    colors: { main: "#00d2ff", sub: "#0088cc", engine: "#ff6600" },
    desc: "Nave padrão de recrutas. Estável e confiável." 
  },
  { 
    id: "alt", name: "Fantasma Roxo", rarity: "Incomum", 
    effects: ["glow"], 
    colors: { main: "#a855f7", sub: "#6b21a8", engine: "#ff00aa" },
    desc: "Possui revestimento especial stealth com Glow animado."
  },
  { 
    id: "neon", name: "Neon Tóxico", rarity: "Incomum", 
    effects: ["glow", "trail", "neonPulse"], 
    colors: { main: "#00ffaa", sub: "#00aa77", neon: "#00ffaa", engine: "#00ffaa" },
    desc: "Chassi modificado que emite pulsos de energia e rastro Tóxico."
  },
  { 
    id: "rare", name: "Ouro Solar", rarity: "Rara", 
    effects: ["glow", "particles", "trail"], 
    colors: { main: "#facc15", sub: "#ca8a04", neon: "#ffaa00", engine: "#ffaa00" },
    desc: "Ligas de ouro marciano. Emite partículas estelares vibrantes."
  },
  { 
    id: "super_rare", name: "Azul Titânio", rarity: "Super Rara", 
    effects: ["glow", "particles", "trail", "animation"], 
    colors: { main: "#3b82f6", sub: "#1d4ed8", neon: "#60a5fa", engine: "#3b82f6" },
    desc: "Exaustores de antimatéria gerando propulsão ultra focada."
  },
  { 
    id: "legendary", name: "Rubi Carmesim", rarity: "Lendária", 
    effects: ["glow", "particles", "trail", "animation", "energyCore"], 
    colors: { main: "#ef4444", sub: "#b91c1c", neon: "#ff0000", engine: "#ffcc00" },
    desc: "Núcleos de energia Carmesim reativos. A elite da frota."
  },
  { 
    id: "ultra", name: "Vórtice Negro", rarity: "Ultra Lendária", 
    effects: ["glow", "particles", "trail", "animation", "energyCore", "neonPulse"], 
    colors: { main: "#111111", sub: "#000000", neon: "#c084fc", engine: "#c084fc" },
    desc: "Tecnologia alienígena proibida. Distorce o espaço ao redor."
  },

  // MASTERY SKINS (Unlocked by High Score)
  { 
    id: "mastery_common", name: "Desafiante", rarity: "Comum", 
    effects: ["glow"], 
    colors: { main: "#94a3b8", sub: "#64748b", engine: "#ffffff" },
    desc: "Marca de um piloto perseverante.",
    isMastery: true, masteryPoints: 1000
  },
  { 
    id: "mastery_uncommon", name: "Veterano", rarity: "Incomum", 
    effects: ["glow", "trail"], 
    colors: { main: "#14b8a6", sub: "#0f766e", engine: "#14b8a6" },
    desc: "Nave concedida ao suportar a fronteira.",
    isMastery: true, masteryPoints: 2000
  },
  { 
    id: "mastery_rare", name: "Elite Esmeralda", rarity: "Rara", 
    effects: ["glow", "trail", "particles"], 
    colors: { main: "#10b981", sub: "#047857", neon: "#34d399", engine: "#10b981" },
    desc: "Armadura viva de obsidiana e luzes Esmeraldas.",
    isMastery: true, masteryPoints: 3000
  },
  { 
    id: "mastery_super", name: "Plasma Cósmico", rarity: "Super Rara", 
    effects: ["glow", "trail", "particles", "neonPulse"], 
    colors: { main: "#ec4899", sub: "#be185d", neon: "#f472b6", engine: "#ec4899" },
    desc: "Alimentada pelas tempestades de Plasma.",
    isMastery: true, masteryPoints: 4000
  },
  { 
    id: "mastery_legendary", name: "Mestre Estelar", rarity: "Lendária", 
    effects: ["glow", "trail", "particles", "neonPulse", "energyCore"], 
    colors: { main: "#f59e0b", sub: "#b45309", neon: "#fbbf24", engine: "#fff" },
    desc: "Homenagem dourada aos que dominaram o cosmos.",
    isMastery: true, masteryPoints: 5000
  },
  { 
    id: "mastery_ultra", name: "Divindade Ômega", rarity: "Ultra Lendária", 
    effects: ["glow", "trail", "particles", "neonPulse", "energyCore", "animation"], 
    colors: { main: "#ffffff", sub: "#e2e8f0", neon: "#00d2ff", engine: "#00d2ff" },
    desc: "A singularidade suprema. Uma lenda entre as estrelas.",
    isMastery: true, masteryPoints: 6000
  }
];

export const getDynamicPrice = (skin: SkinConfig) => {
  if (skin.isMastery) return 0; // Mastery skins aren't bought
  
  let min = 500, max = 1500;
  if (skin.rarity === "Incomum") { min = 2000; max = 2500; }
  else if (skin.rarity === "Rara") { min = 3000; max = 3500; }
  else if (skin.rarity === "Super Rara") { min = 4000; max = 4500; }
  else if (skin.rarity === "Lendária") { min = 5000; max = 5500; }
  else if (skin.rarity === "Ultra Lendária") { min = 6000; max = 6500; }

  let score = 0;
  skin.effects.forEach(eff => {
    if (eff === "glow") score += 0.15; 
    if (eff === "particles") score += 0.25; 
    if (eff === "trail") score += 0.15; 
    if (eff === "animation") score += 0.2; 
    if (eff === "energyCore") score += 0.2; 
    if (eff === "neonPulse") score += 0.15; 
  });
  
  if(score > 1.0) score = 1.0;
  return Math.floor(min + (max - min) * score);
};
