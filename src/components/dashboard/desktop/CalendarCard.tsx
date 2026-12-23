import { useMemo, useState } from "react";
import { eachDayOfInterval, eachMonthOfInterval, endOfMonth, format, getDay, parseISO, startOfMonth } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import type { DailySummaryPoint } from "@/api/routes/get-dashboard-daily";
import { performanceColor, type DashboardPreferences } from "@/lib/dashboard-preferences";
import { formatDayMonth, formatInt, formatMoney } from "@/lib/format";
import { DK_CARD } from "@/components/desktop/styles";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];
const iso = (date: Date) => format(date, "yyyy-MM-dd");

// "+120", "−105", "+1,2 mil".
function shortMoney(value: number) {
  const abs = Math.abs(value);
  const text = abs >= 1000 ? `${(abs / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil` : formatInt(Math.round(abs));
  return value === 0 ? "0" : `${value > 0 ? "+" : "−"}${text}`;
}

/** Fundo pelo tamanho do resultado em relação ao maior do mês. */
function tint(token: string, value: number, max: number) {
  const share = Math.abs(value) / max;
  const pct = value > 0 ? (share > 0.66 ? 24 : share > 0.33 ? 15 : 8) : share > 0.66 ? 24 : share > 0.33 ? 17 : 12;
  return `color-mix(in srgb, ${token} ${pct}%, transparent)`;
}

/** Mês em grade, cada dia pintado pelo resultado. Clicar num dia mostra as apostas ao lado. */
export function CalendarCard({
  dailyData,
  startDate,
  endDate,
  colors,
  selected,
  onSelect,
}: {
  dailyData: DailySummaryPoint[];
  startDate: string;
  endDate: string;
  colors: DashboardPreferences["performanceColors"];
  selected: string;
  onSelect: (day: string) => void;
}) {
  const today = iso(new Date());
  const lastDay = endDate > today && startDate <= today ? today : endDate;
  const months = useMemo(
    () => eachMonthOfInterval({ start: parseISO(startDate), end: parseISO(lastDay) }),
    [startDate, lastDay],
  );
  // O mês escolhido nas setas vale só pro período em que foi escolhido.
  const periodKey = `${startDate}|${endDate}`;
  const [picked, setPicked] = useState<{ key: string; index: number } | null>(null);
  const index = Math.min(Math.max(picked?.key === periodKey ? picked.index : months.length - 1, 0), months.length - 1);
  const month = months[index];

  const byDay = useMemo(() => new Map(dailyData.map((d) => [d.date, d])), [dailyData]);
  const days = eachDayOfInterval({ start: startOfMonth(month), end: endOfMonth(month) });
  const lead = (getDay(days[0]) + 6) % 7;
  const inMonth = days.map((d) => byDay.get(iso(d))).filter((d): d is DailySummaryPoint => !!d);
  const max = Math.max(1, ...inMonth.map((d) => Math.abs(d.profitDay)));
  const ups = inMonth.filter((d) => d.profitDay > 0).length;
  const downs = inMonth.filter((d) => d.profitDay < 0).length;
  const name = format(month, month.getFullYear() === new Date().getFullYear() ? "MMMM" : "MMMM yyyy", { locale: ptBR });
  const nav = "flex h-7 w-7 items-center justify-center rounded-md text-ink2 hover:bg-surface2 hover:text-foreground disabled:pointer-events-none disabled:opacity-30";

  return (
    <section className={cn(DK_CARD, "min-w-0 p-6 pt-5")} aria-label="Calendário">
      <div className="mb-3 flex items-center gap-3">
        <h2 className="text-[15px] font-semibold capitalize">{name}</h2>
        <span className="truncate text-xs text-ink3">
          {ups} {ups === 1 ? "dia" : "dias"} no positivo, {downs} no negativo
        </span>
        <div className="-mr-2 ml-auto flex gap-1">
          <button type="button" aria-label="Mês anterior" disabled={index <= 0} onClick={() => setPicked({ key: periodKey, index: index - 1 })} className={nav}>
            <CaretLeft size={14} />
          </button>
          <button type="button" aria-label="Próximo mês" disabled={index >= months.length - 1} onClick={() => setPicked({ key: periodKey, index: index + 1 })} className={nav}>
            <CaretRight size={14} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-[5px]">
        {WEEKDAYS.map((w) => (
          <div key={w} className="pb-1 text-xs text-ink3">{w}</div>
        ))}
        {Array.from({ length: lead }, (_, i) => <div key={`lead-${i}`} />)}
        {days.map((date) => {
          const day = iso(date);
          const inPeriod = day >= startDate && day <= endDate;
          const point = inPeriod ? byDay.get(day) : undefined;
          const value = point?.profitDay ?? 0;
          const token = colors.enabled && value !== 0 ? performanceColor(value, colors) : null;
          const bets = point?.totalBets ?? 0;
          const label = point
            ? `${formatDayMonth(day)} · ${formatInt(bets)} ${bets === 1 ? "aposta" : "apostas"} · ${formatMoney(value, { signed: true })}`
            : formatDayMonth(day);
          const Cell = point ? "button" : "div";
          return (
            <Cell
              key={day}
              {...(point ? { type: "button" as const, onClick: () => onSelect(day), "aria-pressed": selected === day } : {})}
              aria-label={label}
              title={label}
              className={cn(
                "flex h-[50px] min-w-0 flex-col justify-between rounded-lg px-2.5 py-1.5 text-left",
                point && "cursor-pointer transition-[filter] hover:brightness-125",
                point && !token && "bg-surface2",
                selected === day && point && "ring-2 ring-inset ring-accent-text",
              )}
              style={token ? { background: tint(token, value, max) } : undefined}
            >
              <span className={cn("text-[11px] leading-none tabular-nums", point ? "text-ink2" : "text-ink3", day === today && "font-semibold text-accent-text")}>
                {date.getDate()}
              </span>
              {point && <span className="truncate text-[13px] font-semibold leading-none tabular-nums">{shortMoney(value)}</span>}
            </Cell>
          );
        })}
      </div>
    </section>
  );
}
