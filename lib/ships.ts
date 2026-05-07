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
  }
];
