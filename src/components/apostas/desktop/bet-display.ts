// Textos da linha e do painel de aposta no desktop.
import { format, isToday, isYesterday } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { BetItem } from "@/api/routes/get-bets";
import { betDate } from "@/lib/bet-grouping";
import { betLegs } from "@/lib/bet-legs";
import { mapResultToStatus } from "@/lib/bet-status";
import { formatMoney, formatOdd } from "@/lib/format";

/** Na múltipla a linha junta os palpites: "Como vence + Genoa marca". */
export function marketLine(bet: BetItem): string {
  const legs = betLegs(bet);
  if (!legs) return bet.market;
  return legs.legs.map((l) => l.market).filter(Boolean).join(" + ") || legs.shared || bet.market;
}

export function gameTitle(bet: BetItem): string {
  const legs = betLegs(bet);
  return legs ? `Múltipla de ${legs.count} jogos` : bet.game;
}

/** "Hoje, 22 dez", "Ontem, 21 dez", "Sexta, 18 dez". */
export function dayTitle(key: string): string {
  const date = new Date(`${key}T12:00:00`);
  const word = isToday(date) ? "Hoje" : isYesterday(date) ? "Ontem" : format(date, "EEEE", { locale: ptBR }).replace("-feira", "");
  return `${word[0].toUpperCase()}${word.slice(1)}, ${format(date, "d MMM", { locale: ptBR })}`;
}

/** "15:30" no dia de hoje, "18/12 15:30" nos outros. */
export function whenLabel(bet: BetItem): string {
  const date = betDate(bet);
  return format(date, isToday(date) ? "HH:mm" : "dd/MM HH:mm");
}

/** Coluna do resultado na lista. */
export function resultCell(bet: BetItem): { text: string; className: string } {
  const status = mapResultToStatus(bet);
  // Azul é o pendente no app todo; apagada fica só a devolvida, que já acabou.
  if (status === "pendente") return { text: "aberta", className: "font-medium text-accent-text" };
  if (status === "cancelada") return { text: "devolvida", className: "text-ink3" };
  const profit = Number(bet.profit ?? 0);
  const cents = Math.round(profit * 100);
  return {
    text: formatMoney(profit, { signed: true }),
    className: cents > 0 ? "font-medium text-success" : cents < 0 ? "font-medium text-danger" : "text-ink2",
  };
}

/** Odd com vírgula no desktop novo ("1,90"). */
export const oddLabel = (odd: number | string) => formatOdd(odd, { decimals: 2 }).replace(".", ",");
