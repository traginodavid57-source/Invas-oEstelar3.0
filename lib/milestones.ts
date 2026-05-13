export interface MilestoneReward {
  level: number;
  type: "ship" | "weapon" | "skin" | "trail_color" | "bullet_color";
  itemId: string;
  name: string;
  description: string;
  value?: any; // for colors
}

export const MILESTONES_REWARDS: MilestoneReward[] = [
  { level: 5, type: "ship", itemId: "phoenix_scarlet", name: "Fênix Escarlate", description: "Uma variante rústica e potente da Fênix." },
  { level: 10, type: "weapon", itemId: "pulsor", name: "Pulsor Especial", description: "Tiro duplo paralelo equilibrado." },
  { level: 15, type: "skin", itemId: "mystic_nebula", name: "Nebulosa Mística", description: "Skin com cores que mudam de acordo com o setor." },
  { level: 20, type: "weapon", itemId: "fusion_v2", name: "Laser de Fusão", description: "Raio que atravessa múltiplos inimigos (Piercing)." },
  { level: 25, type: "ship", itemId: "ice_titan", name: "Titã de Gelo", description: "Blindagem de criostilo ultra resistente." },
  { level: 30, type: "weapon", itemId: "quantum_v2", name: "Canhão Quântico", description: "3 tiros em leque (V-Shape)." },
  { level: 35, type: "skin", itemId: "stellar_vacuum", name: "Vácuo Estelar", description: "Efeito de transparência e distorção." },
  { level: 40, type: "weapon", itemId: "vacuum_v2", name: "Raio do Vácuo", description: "Explosão em área (AOE) no impacto." },
  { level: 45, type: "ship", itemId: "plasma_sentry", name: "Sentinela de Plasma", description: "Nave ágil com geradores de plasma integrados." },
  { level: 50, type: "weapon", itemId: "vortex_v2", name: "Canhão Vórtice", description: "Projéteis que perseguem inimigos (Homing)." },
  { level: 55, type: "skin", itemId: "galactic_core", name: "NÚCLEO GALÁCTICO", description: "Efeito de brilho intenso de estrela." },
  { level: 60, type: "weapon", itemId: "stellar_v2", name: "Disparo Estelar", description: "Tiros que rebatem nas bordas (Ricochete)." },
  { level: 65, type: "bullet_color", itemId: "black_hole_shot", name: "Tiro Buraco Negro", description: "Projéteis com bordas escuras.", value: "#111111" },
  { level: 70, type: "weapon", itemId: "antimatter_v2", name: "Tiro de Antimatéria", description: "Reduz drasticamente a velocidade dos inimigos." },
  { level: 75, type: "ship", itemId: "obsidian_vanguard", name: "Vanguarda de Obsidiana", description: "A nave mais furtiva da galáxia." },
  { level: 80, type: "weapon", itemId: "neutron_v2", name: "Mega Tiro de Nêutrons", description: "Projétil gigante de alto impacto." },
  { level: 85, type: "trail_color", itemId: "rainbow_warp", name: "Dobra Arco-Íris", description: "Rastro multicolorido psicodélico.", value: "rainbow" },
  { level: 90, type: "weapon", itemId: "singularity_v2", name: "Singularidade", description: "Dano pula entre inimigos próximos (Chain)." },
  { level: 95, type: "ship", itemId: "celestial_emperor", name: "Imperador Celestial", description: "O ápice da engenharia militar." },
  { level: 100, type: "weapon", itemId: "omega_v2", name: "Protocolo Omega", description: "Disparo especial que limpa a tela de inimigos." },
];

export const calculateXP = (kills: number, matches: number) => {
  return (kills * 10) + (matches * 50);
};

export const calculateLevel = (xp: number) => {
  const lvl = Math.floor(xp / 1000) + 1;
  return Math.min(100, lvl);
};
