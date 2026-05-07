export type DroneType = "attack" | "shield";

export interface DroneConfig {
  id: string;
  name: string;
  type: DroneType;
  cost: number;
  description: string;
  color: string;
}

export const DRONES_CONFIG: DroneConfig[] = [
  {
    id: "drone_alpha",
    name: "Drone Alpha (Ataque)",
    type: "attack",
    cost: 5000,
    description: "Dispara automaticamente contra o meteoro mais próximo a cada 2 segundos.",
    color: "#ff3333"
  },
  {
    id: "drone_shield",
    name: "Drone Shield (Defesa)",
    type: "shield",
    cost: 7500,
    description: "Cria um escudo que absorve um impacto. Cooldown de 15 segundos.",
    color: "#00ffff"
  }
];
