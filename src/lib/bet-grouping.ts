import { format, getISOWeek } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { BetItem } from "@/api/routes/get-bets";
import { sortBySameGame } from "./bet-same-game";
import { settledProfit } from "./bet-status";

export interface DayGroup {
  key: string;
  label: string;
  total: number;
  bets: BetItem[];
}
export interface WeekGroup {
  key: string;
  label: string;
  total: number;
  days: DayGroup[];
}
export interface MonthGroup {
  key: string;
  label: string;
  count: number;
  total: number;
  weeks: WeekGroup[];
  /** Mês aberto cujas linhas ainda estão chegando. */
  loading?: boolean;
}

/** "2026-09" → "Setembro 2026". */
export function monthLabel(key: string): string {
  return capitalize(format(new Date(`${key}-01T12:00:00`), "MMMM yyyy", { locale: ptBR }));
}

function capitalize(s: string) {
  return s.length ? s[0].toUpperCase() + s.slice(1) : s;
}

// A data que manda e a do jogo; sem evento identificado cai na data em que a
// aposta foi planilhada. Mesma regra do backend (coalesce em bet-date.ts) —
// filtro, ordenacao e agrupamento tem que concordar.
export function betDate(bet: BetItem): Date {
  return new Date(bet.eventStartAt ?? bet.betTime);
}

// Mês > semana ISO > dia, do mais recente pro mais antigo, com o lucro
// liquidado somado em cada nível.
export function groupBets(apostas: BetItem[]): MonthGroup[] {
  const sorted = [...apostas].sort((a, b) => betDate(b).getTime() - betDate(a).getTime());

  const months = new Map<string, MonthGroup>();
  for (const bet of sorted) {
    const date = betDate(bet);
    const monthKey = format(date, "yyyy-MM");
    const weekKey = `${format(date, "yyyy")}-W${getISOWeek(date)}`;
    const dayKey = format(date, "yyyy-MM-dd");

    if (!months.has(monthKey)) {
      months.set(monthKey, { key: monthKey, label: capitalize(format(date, "MMMM yyyy", { locale: ptBR })), count: 0, total: 0, weeks: [] });
    }
    const month = months.get(monthKey)!;
    month.count += 1;
    month.total += settledProfit(bet);

    let week = month.weeks.find((w) => w.key === weekKey);
    if (!week) {
      week = { key: weekKey, label: `Semana ${getISOWeek(date)}`, total: 0, days: [] };
      month.weeks.push(week);
    }
    week.total += settledProfit(bet);

    let day = week.days.find((d) => d.key === dayKey);
    if (!day) {
      day = { key: dayKey, label: capitalize(format(date, "EEEE dd", { locale: ptBR })), total: 0, bets: [] };
      week.days.push(day);
    }
    day.total += settledProfit(bet);
    day.bets.push(bet);
  }

  for (const month of months.values()) {
    for (const week of month.weeks) {
      for (const day of week.days) day.bets = sortBySameGame(day.bets);
    }
  }

  return Array.from(months.values());
}

export function betIdsOfMonth(month: MonthGroup): number[] {
  return month.weeks.flatMap((w) => w.days.flatMap((d) => d.bets.map((b) => b.id)));
}

export function groupCheckState(ids: number[], selected: Set<number>): boolean | "indeterminate" {
  if (ids.length === 0) return false;
  const selectedCount = ids.filter((id) => selected.has(id)).length;
  if (selectedCount === 0) return false;
  if (selectedCount === ids.length) return true;
  return "indeterminate";
}
