
export type RankTitle = 
  | "Recruta Espacial"
  | "Piloto de Elite" 
  | "Comandante Estelar"
  | "Lenda Galáctica";

export function getRankTitle(score: number): RankTitle {
  if (score <= 5000) return "Recruta Espacial";
  if (score <= 20000) return "Piloto de Elite";
  if (score <= 50000) return "Comandante Estelar";
  return "Lenda Galáctica";
}

export function isVeteran(playedMatches: number): boolean {
  return playedMatches >= 100;
}
