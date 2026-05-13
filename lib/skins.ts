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
  isMilestone?: boolean;
  levelRequired?: number;
}

export const SKINS_CONFIG: SkinConfig[] = [
  // --- COMUM ---
  { 
    id: "basic", name: "Estelar Clássica", rarity: "Comum", 
    effects: [], 
    colors: { main: "#00d2ff", sub: "#0088cc", engine: "#ff6600" },
    desc: "Nave padrão de recrutas. Estável e confiável." 
  },
  { 
    id: "common_1", name: "Exploradora Cinza", rarity: "Comum", 
    effects: [], 
    colors: { main: "#94a3b8", sub: "#475569", engine: "#cbd5e1" },
    desc: "Modelo básico reforçado para longas viagens interestelares." 
  },
  { 
    id: "common_2", name: "Eco-Nave", rarity: "Comum", 
    effects: [], 
    colors: { main: "#84cc16", sub: "#4d7c0f", engine: "#bef264" },
    desc: "Propulsão de energia limpa vinda de biomas distantes." 
  },

  // --- INCOMUM ---
  { 
    id: "alt", name: "Fantasma Roxo", rarity: "Incomum", 
    effects: ["glow"], 
    colors: { main: "#a855f7", sub: "#6b21a8", engine: "#ff00aa" },
    desc: "Possui revestimento especial stealth com Glow animado."
  },
  { 
    id: "uncommon_1", name: "Nebulosa Esmeralda", rarity: "Incomum", 
    effects: ["glow"], 
    colors: { main: "#10b981", sub: "#064e3b", engine: "#34d399" },
    desc: "Revestida com cristais de nebulosas gasosas."
  },
  { 
    id: "uncommon_2", name: "Ciber-Punk", rarity: "Incomum", 
    effects: ["glow", "neonPulse"], 
    colors: { main: "#d946ef", sub: "#701a75", neon: "#fae8ff", engine: "#d946ef" },
    desc: "Visual retrô-futurista com LEDs de alta intensidade."
  },
  { 
    id: "neon", name: "Neon Tóxico", rarity: "Incomum", 
    effects: ["glow", "trail", "neonPulse"], 
    colors: { main: "#00ffaa", sub: "#00aa77", neon: "#00ffaa", engine: "#00ffaa" },
    desc: "Chassi modificado que emite pulsos de energia e rastro Tóxico."
  },

  // --- RARA ---
  { 
    id: "rare_2", name: "Tempestade Azul", rarity: "Rara", 
    effects: ["glow", "trail"], 
    colors: { main: "#2563eb", sub: "#1e3a8a", neon: "#93c5fd", engine: "#2563eb" },
    desc: "Gera seu próprio micro-clima de raios e descargas."
  },
  { 
    id: "rare_1", name: "Cometa Ametista", rarity: "Rara", 
    effects: ["glow", "particles"], 
    colors: { main: "#a855f7", sub: "#4c1d95", neon: "#e9d5ff", engine: "#a855f7" },
    desc: "Forjada no núcleo de um cometa de cristal violeta."
  },
  { 
    id: "rare", name: "Ouro Solar", rarity: "Rara", 
    effects: ["glow", "particles", "trail"], 
    colors: { main: "#facc15", sub: "#ca8a04", neon: "#ffaa00", engine: "#ffaa00" },
    desc: "Ligas de ouro marciano. Emite partículas estelares vibrantes."
  },

  // --- SUPER RARA ---
  { 
    id: "super_rare_2", name: "Vento Estelar", rarity: "Super Rara", 
    effects: ["glow", "trail", "neonPulse"], 
    colors: { main: "#06b6d4", sub: "#164e63", neon: "#a5f3fc", engine: "#06b6d4" },
    desc: "Aerodinâmica perfeita para cortar o vácuo espacial."
  },
  { 
    id: "super_rare_1", name: "Estrela de Prata", rarity: "Super Rara", 
    effects: ["glow", "particles", "animation"], 
    colors: { main: "#e2e8f0", sub: "#64748b", neon: "#f8fafc", engine: "#94a3b8" },
    desc: "Chrome interestelar puro, reflete a luz de mil sóis."
  },
  { 
    id: "super_rare", name: "Azul Titânio", rarity: "Super Rara", 
    effects: ["glow", "particles", "trail", "animation"], 
    colors: { main: "#3b82f6", sub: "#1d4ed8", neon: "#60a5fa", engine: "#3b82f6" },
    desc: "Exaustores de antimatéria gerando propulsão ultra focada."
  },

  // --- LENDÁRIA ---
  { 
    id: "legendary_1", name: "Sol Negro", rarity: "Lendária", 
    effects: ["glow", "particles", "energyCore", "neonPulse"], 
    colors: { main: "#f97316", sub: "#431407", neon: "#fed7aa", engine: "#fb923c" },
    desc: "Alimentada pela energia de um eclipse eterno."
  },
  { 
    id: "legendary_2", name: "Fênix Cósmica", rarity: "Lendária", 
    effects: ["glow", "particles", "trail", "energyCore"], 
    colors: { main: "#ef4444", sub: "#7f1d1d", neon: "#fca5a5", engine: "#ef4444" },
    desc: "Renascida das cinzas de uma supernova catastrófica."
  },
  { 
    id: "legendary", name: "Rubi Carmesim", rarity: "Lendária", 
    effects: ["glow", "particles", "trail", "animation", "energyCore"], 
    colors: { main: "#ef4444", sub: "#b91c1c", neon: "#ff0000", engine: "#ffcc00" },
    desc: "Núcleos de energia Carmesim reativos. A elite da frota."
  },

  // --- ULTRA LENDÁRIA ---
  { 
    id: "ultra_1", name: "Singularidade", rarity: "Ultra Lendária", 
    effects: ["glow", "particles", "trail", "animation", "energyCore", "neonPulse"], 
    colors: { main: "#0f172a", sub: "#000000", neon: "#6366f1", engine: "#4f46e5" },
    desc: "O ponto onde a física deixa de existir."
  },
  { 
    id: "ultra_2", name: "Eternidade", rarity: "Ultra Lendária", 
    effects: ["glow", "particles", "trail", "animation", "energyCore", "neonPulse"], 
    colors: { main: "#ffffff", sub: "#94a3b8", neon: "#facc15", engine: "#f59e0b" },
    desc: "Uma relíquia do fim dos tempos, pura luz sólida."
  },
  { 
    id: "ultra", name: "Vórtice Negro", rarity: "Ultra Lendária", 
    effects: ["glow", "particles", "trail", "animation", "energyCore", "neonPulse"], 
    colors: { main: "#111111", sub: "#000000", neon: "#c084fc", engine: "#c084fc" },
    desc: "Tecnologia alienígena proibida. Distorce o espaço ao redor."
  },

  // --- MASTERY SKINS (Unlocked by High Score) ---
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
  },
  // --- MILESTONE REWARDS SKINS ---
  {
    id: "mystic_nebula", name: "Nebulosa Mística", rarity: "Super Rara",
    effects: ["glow", "animation", "neonPulse"],
    colors: { main: "#1e3a8a", sub: "#4c1d95", neon: "#8b5cf6", engine: "#8b5cf6" },
    desc: "Skin com cores que mudam de acordo com o setor. Desbloqueia no Nível 15.",
    isMilestone: true, levelRequired: 15
  },
  {
    id: "stellar_vacuum", name: "Vácuo Estelar", rarity: "Lendária",
    effects: ["glow", "particles", "animation"],
    colors: { main: "#000000", sub: "#111111", neon: "#ffffff", engine: "#0f172a" },
    desc: "Efeito de transparência e distorção. Desbloqueia no Nível 35.",
    isMilestone: true, levelRequired: 35
  },
  {
    id: "galactic_core", name: "Núcleo Galáctico", rarity: "Lendária",
    effects: ["glow", "particles", "energyCore"],
    colors: { main: "#ffffff", sub: "#fbbf24", neon: "#facc15", engine: "#f59e0b" },
    desc: "Efeito de brilho intenso de estrela. Desbloqueia no Nível 55.",
    isMilestone: true, levelRequired: 55
  },
  {
    id: "event_horizon", name: "Horizonte de Eventos", rarity: "Ultra Lendária",
    effects: ["glow", "particles", "trail", "energyCore", "neonPulse"],
    colors: { main: "#000000", sub: "#000000", neon: "#6d28d9", engine: "#4c1d95" },
    desc: "Skin que absorve a luz ao redor. Desbloqueia no Nível 80.",
    isMilestone: true, levelRequired: 80
  },
  {
    id: "cosmic_god", name: "Deus Cósmico", rarity: "Ultra Lendária",
    effects: ["glow", "particles", "trail", "animation", "energyCore", "neonPulse"],
    colors: { main: "#ffffff", sub: "#0ea5e9", neon: "#38bdf8", engine: "#0284c7" },
    desc: "A transformação final: Você se torna a própria galáxia. Desbloqueia no Nível 100.",
    isMilestone: true, levelRequired: 100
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
