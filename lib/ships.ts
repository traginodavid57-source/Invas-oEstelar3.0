export interface ShipStats {
  speed: number;    // 1-10 scale for UI
  attack: number;   // 1-10 scale for UI
  defense: number;  // 1-10 scale for UI
}

export interface ShipConfig {
  id: string;
  name: string;
  cost: number;
  description: string;
  stats: ShipStats;
  magnetismMult: number;
  speedMult: number;
  fireRateMult: number;
  shieldDuration: number; // in frames or seconds? Let's use seconds
  bonusLives: number;
  bulletColor: string;
  trailColor: string;
  isMilestone?: boolean;
  levelRequired?: number;
}

export const SHIPS_CONFIG: ShipConfig[] = [
  {
    id: "interceptor",
    name: "INTERCEPTADORA",
    cost: 0,
    description: "Modelo padrão da Federação. Equilibrada e versátil.",
    stats: { speed: 5, attack: 5, defense: 5 },
    magnetismMult: 1.0,
    speedMult: 1.0,
    fireRateMult: 1.0,
    shieldDuration: 6,
    bonusLives: 0,
    bulletColor: "#00d2ff",
    trailColor: "#00d2ff"
  },
  {
    id: "explorer",
    name: "SONDA EXPLORADORA",
    cost: 250000,
    description: "Especializada em coleta de recursos e farm de moedas.",
    stats: { speed: 7, attack: 4, defense: 4 },
    magnetismMult: 2.0,
    speedMult: 1.1,
    fireRateMult: 1.0,
    shieldDuration: 5,
    bonusLives: 0,
    bulletColor: "#00ffaa",
    trailColor: "#00ffaa"
  },
  {
    id: "phoenix",
    name: "FENIX DE ASSALTO",
    cost: 450000,
    description: "Chassi modificado para ataques rápidos e letais.",
    stats: { speed: 6, attack: 9, defense: 4 },
    magnetismMult: 1.0,
    speedMult: 1.0,
    fireRateMult: 1.3, // 30% faster
    shieldDuration: 5,
    bonusLives: 0,
    bulletColor: "#ff3333",
    trailColor: "#ff3333"
  },
  {
    id: "bulwark",
    name: "BALUARTE PESADA",
    cost: 700000,
    description: "Um tanque espacial projetado para aguentar o castigo.",
    stats: { speed: 4, attack: 6, defense: 10 },
    magnetismMult: 1.0,
    speedMult: 0.9,
    fireRateMult: 0.9,
    shieldDuration: 12,
    bonusLives: 1,
    bulletColor: "#ffaa00",
    trailColor: "#ffaa00"
  },
  // --- MILESTONE SHIPS ---
  {
    id: "phoenix_scarlet",
    name: "Fênix Escarlate",
    cost: 0,
    description: "Uma variante rústica e potente da Fênix. Desbloqueia no Nível 5.",
    stats: { speed: 6, attack: 10, defense: 4 },
    magnetismMult: 1.0,
    speedMult: 1.0,
    fireRateMult: 1.4,
    shieldDuration: 5,
    bonusLives: 0,
    bulletColor: "#ff0000",
    trailColor: "#ff4400",
    isMilestone: true,
    levelRequired: 5
  },
  {
    id: "ice_titan",
    name: "Titã de Gelo",
    cost: 0,
    description: "Blindagem de criostilo ultra resistente. Desbloqueia no Nível 25.",
    stats: { speed: 3, attack: 7, defense: 10 },
    magnetismMult: 1.2,
    speedMult: 0.8,
    fireRateMult: 0.8,
    shieldDuration: 15,
    bonusLives: 1,
    bulletColor: "#00ffff",
    trailColor: "#aaffff",
    isMilestone: true,
    levelRequired: 25
  },
  {
    id: "plasma_sentry",
    name: "Sentinela de Plasma",
    cost: 0,
    description: "Nave ágil com geradores de plasma integrados. Desbloqueia no Nível 45.",
    stats: { speed: 9, attack: 6, defense: 6 },
    magnetismMult: 1.5,
    speedMult: 1.2,
    fireRateMult: 1.1,
    shieldDuration: 6,
    bonusLives: 0,
    bulletColor: "#ff00ff",
    trailColor: "#ff00ff",
    isMilestone: true,
    levelRequired: 45
  },
  {
    id: "obsidian_vanguard",
    name: "Vanguarda de Obsidiana",
    cost: 0,
    description: "A nave mais furtiva da galáxia. Desbloqueia no Nível 70.",
    stats: { speed: 10, attack: 5, defense: 8 },
    magnetismMult: 3.0,
    speedMult: 1.3,
    fireRateMult: 1.0,
    shieldDuration: 8,
    bonusLives: 1,
    bulletColor: "#333333",
    trailColor: "#000000",
    isMilestone: true,
    levelRequired: 70
  },
  {
    id: "celestial_emperor",
    name: "Imperador Celestial",
    cost: 0,
    description: "O ápice da engenharia militar. Desbloqueia no Nível 90.",
    stats: { speed: 10, attack: 10, defense: 10 },
    magnetismMult: 2.5,
    speedMult: 1.5,
    fireRateMult: 1.5,
    shieldDuration: 20,
    bonusLives: 2,
    bulletColor: "#ffffff",
    trailColor: "#ffaa00",
    isMilestone: true,
    levelRequired: 90
  }
];
