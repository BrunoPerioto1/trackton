import type { BetItem } from "@/api/routes/get-bets";
import { isMultiGame } from "./bet-legs";

// Cada casa escreve o jogo de um jeito ("PSG" / "Paris Saint-Germain") e a API
// não manda id do evento. Como um time só joga uma vez por dia, basta UM dos
// lados bater (no mesmo esporte) pra ser o mesmo jogo.
function teamKeys(bet: BetItem): string[] {
  // "Múltipla (2 jogos)" é rótulo, não jogo: duas delas não são o mesmo jogo.
  if (isMultiGame(bet.game)) return [`multipla:${bet.id}`];
  return bet.game
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .split(/\s+(?:x|vs\.?)\s+/)
    .map((team) => team.replace(/\b(?:fc|cf|afc|sc|kv)\b/g, "").replace(/\butd\b/g, "united").replace(/[^a-z0-9]+/g, " ").trim())
    .filter(Boolean)
    .map((team) => `${bet.sportId ?? bet.sport}:${team}`);
}

// Junta as apostas do mesmo jogo, sem mexer no resto da ordem: cada jogo fica
// onde a primeira aposta dele já estava. Recebe as apostas de UM dia.
export function sortBySameGame(bets: BetItem[]): BetItem[] {
  const games: { teams: Set<string>; bets: BetItem[] }[] = [];
  for (const bet of bets) {
    const teams = teamKeys(bet);
    let game = games.find((g) => teams.some((t) => g.teams.has(t)));
    if (!game) {
      game = { teams: new Set(), bets: [] };
      games.push(game);
    }
    for (const t of teams) game.teams.add(t);
    game.bets.push(bet);
  }
  return games.flatMap((g) => g.bets);
}

/** Mesma junção de `sortBySameGame`, mas devolvendo um grupo por jogo (lista do celular). */
export function groupSameGame(bets: BetItem[]): BetItem[][] {
  const games: { teams: Set<string>; bets: BetItem[] }[] = [];
  for (const bet of bets) {
    const teams = teamKeys(bet);
    let game = games.find((g) => teams.some((t) => g.teams.has(t)));
    if (!game) {
      game = { teams: new Set(), bets: [] };
      games.push(game);
    }
    for (const t of teams) game.teams.add(t);
    game.bets.push(bet);
  }
  return games.map((g) => g.bets);
}
