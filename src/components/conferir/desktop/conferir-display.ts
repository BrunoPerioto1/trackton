import { ResultIdEnum } from "@/api/routes/result-id";
import type { SettlementSuggestion } from "@/api/routes/get-settlement";
import { diaRelativo } from "@/lib/settlement-view";

export const VERDICT = {
  [ResultIdEnum.WON]: { label: "Ganhou", sign: 1 },
  [ResultIdEnum.LOST]: { label: "Perdeu", sign: -1 },
  [ResultIdEnum.HALF_WON]: { label: "Meio ganha", sign: 1 },
  [ResultIdEnum.HALF_LOST]: { label: "Meio perdida", sign: -1 },
  [ResultIdEnum.CANCELED]: { label: "Anulada", sign: 0 },
};

export const verdictOf = (s: SettlementSuggestion) => VERDICT[s.suggestedResultId as keyof typeof VERDICT] ?? VERDICT[ResultIdEnum.CANCELED];

/** "Lyon 2 × 1 Metz"; sem placar ou sem "x" no nome, o jogo como veio. */
export function scoreLine(s: { game: string; homeScore: number | null; awayScore: number | null }) {
  const [home, away] = s.game.split(/\s+x\s+/i);
  if (s.homeScore == null || s.awayScore == null) return s.game;
  return away ? `${home} ${s.homeScore} × ${s.awayScore} ${away}` : `${s.game} · ${s.homeScore} × ${s.awayScore}`;
}

export function rowSubtitle(s: SettlementSuggestion) {
  return [scoreLine(s), s.eventStartAt && diaRelativo(s.eventStartAt)].filter(Boolean).join(" · ");
}

export const explanationParts = (text: string) => text.split(";").map((t) => t.trim()).filter(Boolean);
