import { useEffect, useMemo, useRef, useState } from "react";
import {
  addDays,
  differenceInCalendarDays,
  format,
  isAfter,
  parseISO,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { ptBR } from "date-fns/locale";
import { SlidersHorizontal } from "@phosphor-icons/react";
import type { DashboardMetrics } from "@/api/routes/get-dashboard-metrics";
import type { DailySummaryPoint } from "@/api/routes/get-dashboard-daily";
import type { DatePreset } from "@/hooks/dashboard/use-dashboard-filters";
import { useMe } from "@/hooks/queries/use-me";
import { normalizeDashboardPreferences, performanceColor } from "@/lib/dashboard-preferences";
import { formatMoney, formatOdd, formatPercent, formatInt, houseDisplayName } from "@/lib/format";
import { useInvalidateBetData } from "@/hooks/queries/use-invalidate";
import { usePullToRefresh } from "@/hooks/use-pull-to-refresh";
import { PullToRefreshIndicator } from "@/components/ui/pull-to-refresh";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { Button } from "@/components/ui/button";
import { AccessGlobe } from "@/components/layout/AccessGlobe";
import { MOBILE_PERIODS } from "@/lib/dashboard-periods";
import { stagger } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { DashboardFiltersSheet, countActiveDashboardFilters, type DashboardFiltersDraft } from "./DashboardFiltersSheet";
import { DayDetail } from "../DayDetail";

interface DashboardMobileViewProps {
  filters: { startDate: string; endDate: string; houseIds: number[]; sportIds: number[] };
  preset: DatePreset;
  firstBetDate: string | null;
  metrics: DashboardMetrics;
  dailyData: DailySummaryPoint[];
  /** Ainda são os dados do período anterior (o novo está carregando). */
  stale?: boolean;
  houses: { id: number; name: string }[];
  sports: { id: number; name: string }[];
  onPresetChange: (preset: DatePreset) => void;
  onApplyFilters: (next: DashboardFiltersDraft) => void;
}

type Bar = { key: string; label: string; profit: number; bets: number; day?: string; title: string };

const RESUMO: Record<DatePreset, string> = {
  "7d": "Resumo da semana",
  "14d": "Resumo das 2 semanas",
  currentMonth: "Resumo do mês",
  lastMonth: "Resumo do mês passado",
  "60d": "Resumo dos 60 dias",
  "90d": "Resumo dos 3 meses",
  year: "Resumo do ano",
  allTime: "Resumo geral",
  custom: "Resumo do período",
};

/**
 * Barras do "Dia a dia". Até um mês, uma barra por dia (só até hoje: o fim do
 * mês ainda não aconteceu). Mais que isso, uma por semana ou por mês — 365
 * barras de um pixel não se tocam.
 */
function buildBars(start: string, end: string, daily: DailySummaryPoint[]): Bar[] {
  const today = new Date();
  const from = parseISO(start);
  const to = isAfter(parseISO(end), today) ? today : parseISO(end);
  const total = differenceInCalendarDays(to, from) + 1;
  if (total <= 0) return [];
  const byDay = new Map(daily.map((d) => [d.date.slice(0, 10), d]));

  if (total <= 31) {
    return Array.from({ length: total }, (_, i) => {
      const date = addDays(from, i);
      const key = format(date, "yyyy-MM-dd");
      const point = byDay.get(key);
      return {
        key,
        day: key,
        label: format(date, "d"),
        title: format(date, "EEE, dd MMM", { locale: ptBR }),
        profit: point?.profitDay ?? 0,
        bets: point?.totalBets ?? 0,
      };
    });
  }

  const weekly = total <= 120;
  const buckets = new Map<string, Bar>();
  for (let i = 0; i < total; i++) {
    const date = addDays(from, i);
    const bucketStart = weekly ? startOfWeek(date, { weekStartsOn: 1 }) : startOfMonth(date);
    const key = format(bucketStart, "yyyy-MM-dd");
    const bar =
      buckets.get(key) ??
      ({
        key,
        label: weekly ? format(bucketStart, "dd/MM") : format(bucketStart, "MMM", { locale: ptBR }),
        title: weekly ? `semana de ${format(bucketStart, "dd MMM", { locale: ptBR })}` : format(bucketStart, "MMMM yyyy", { locale: ptBR }),
        profit: 0,
        bets: 0,
      } satisfies Bar);
    const point = byDay.get(format(date, "yyyy-MM-dd"));
    bar.profit += point?.profitDay ?? 0;
    bar.bets += point?.totalBets ?? 0;
    buckets.set(key, bar);
  }
  return [...buckets.values()];
}

/** O gráfico de barras faz o papel do calendário: tocar num dia abre as apostas dele. */
function DailyBars({
  bars,
  selected,
  onSelect,
  color,
}: {
  bars: Bar[];
  selected: string | null;
  onSelect: (bar: Bar) => void;
  color: (value: number) => string;
}) {
  const max = Math.max(1, ...bars.map((b) => Math.abs(b.profit)));
  const hasNegative = bars.some((b) => b.profit < 0);
  // Zero alto quando quase nada é negativo: a parte de baixo só precisa caber o maior red.
  const minNeg = Math.min(0, ...bars.map((b) => b.profit));
  const maxPos = Math.max(0, ...bars.map((b) => b.profit));
  const span = Math.max(1, maxPos - minNeg);
  const zero = hasNegative ? (maxPos / span) * 100 : 100;
  const active = selected ?? bars[bars.length - 1]?.key;
  const showEvery = bars.length <= 12 ? 1 : Math.ceil(bars.length / 8);

  return (
    <div>
      <div className="relative h-[170px]">
        <div className="absolute inset-x-0 border-t border-foreground/15" style={{ top: `${zero}%` }} aria-hidden="true" />
        <div className="absolute inset-0 flex items-stretch gap-[3px]">
          {bars.map((bar, i) => {
            const isActive = bar.key === active;
            const h = (Math.abs(bar.profit) / (hasNegative ? span : max)) * 100;
            return (
              <button
                key={bar.key}
                type="button"
                onClick={() => onSelect(bar)}
                aria-label={`${bar.title}: ${formatMoney(bar.profit, { signed: true })}`}
                className={cn("relative flex-1 rounded-md transition-colors", isActive && "bg-foreground/[0.05]")}
              >
                {bar.profit !== 0 && (
                  <span
                    className={cn("absolute left-[12%] right-[12%] rounded-[3px] animate-bar-in", bar.profit > 0 ? "origin-bottom" : "origin-top")}
                    style={{
                      background: color(bar.profit),
                      opacity: isActive ? 1 : 0.6,
                      height: `${Math.max(1.5, h)}%`,
                      ...(bar.profit > 0 ? { bottom: `${100 - zero}%` } : { top: `${zero}%` }),
                      // Barras crescem do zero em cascata curta; dados novos no
                      // mesmo período (filtro) ajustam altura e cor suavemente.
                      animationDelay: `${Math.min(i, 30) * 12}ms`,
                      transition: "height 320ms var(--ease-out-soft), top 320ms var(--ease-out-soft), bottom 320ms var(--ease-out-soft), opacity 200ms linear, background-color 200ms linear",
                    }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
      <div className="mt-2 flex gap-[3px]" aria-hidden="true">
        {bars.map((bar, i) => (
          <span
            key={bar.key}
            className={cn(
              "flex-1 text-center text-[11px] tabular-nums capitalize",
              bar.key === active ? "font-semibold text-foreground" : "text-zinc-500",
            )}
          >
            {i % showEvery === 0 || bar.key === active ? bar.label : ""}
          </span>
        ))}
      </div>
    </div>
  );
}

function SummaryCard({ label, value, hint, color }: { label: string; value: string; hint: string; color?: string }) {
  return (
    <div className="rounded-2xl bg-foreground/[0.045] px-4 py-4">
      <p className="text-sm text-zinc-400">{label}</p>
      <p className="mt-1 truncate text-[26px] font-semibold leading-tight tabular-nums" style={color ? { color } : undefined}>
        {value}
      </p>
      <p className="mt-1.5 truncate text-[13px] text-zinc-500 tabular-nums">{hint}</p>
    </div>
  );
}

/**
 * Início do celular, enxuto: só o lucro manda no topo; embaixo o período à
 * vista, o dia a dia em barras e o resumo em números grandes. Acerto e por
 * esporte saíram daqui (acerto baixo assusta à toa com EV+).
 */
export function DashboardMobileView({
  filters,
  preset,
  firstBetDate,
  metrics,
  dailyData,
  stale = false,
  houses,
  sports,
  onPresetChange,
  onApplyFilters,
}: DashboardMobileViewProps) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selected, setSelected] = useState<Bar | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const invalidate = useInvalidateBetData();
  const pull = usePullToRefresh(invalidate);
  const { me } = useMe();
  const colors = normalizeDashboardPreferences(me?.dashboardPreferences).performanceColors;
  const color = (v: number) => performanceColor(v, colors);

  // No celular só há Mensal e Anual: um atalho antigo salvo (7 dias, Tudo…)
  // deixaria nenhum dos dois marcado.
  useEffect(() => {
    if (preset !== "custom" && !MOBILE_PERIODS.some((p) => p.value === preset)) onPresetChange("currentMonth");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset]);

  const freshBars = useMemo(() => buildBars(filters.startDate, filters.endDate, dailyData), [filters.startDate, filters.endDate, dailyData]);
  // Enquanto o período novo carrega, as barras do anterior ficam (esmaecidas):
  // montar o ano com os dados do mês dava um gráfico quase vazio por um instante.
  const lastBars = useRef(freshBars);
  if (!stale) lastBars.current = freshBars;
  const bars = stale ? lastBars.current : freshBars;
  const perDay = bars.length > 0 && !!bars[0].day;
  const activeFilters = countActiveDashboardFilters({ preset, houseIds: filters.houseIds, sportIds: filters.sportIds });

  const start = parseISO(filters.startDate);
  const end = parseISO(filters.endDate);
  const elapsedEnd = isAfter(end, new Date()) ? new Date() : end;
  const elapsedDays = Math.max(1, differenceInCalendarDays(elapsedEnd, start) + 1);
  // Período escolhido no calendário aparece inteiro, mesmo com dias futuros.
  const shownEnd = preset === "custom" ? end : elapsedEnd;
  const periodName =
    preset === "currentMonth" || preset === "lastMonth"
      ? format(start, "MMMM", { locale: ptBR }).replace(/^./, (c) => c.toUpperCase())
      : preset === "year"
        ? format(start, "yyyy")
        : MOBILE_PERIODS.find((p) => p.value === preset)?.label ?? "Período";
  const range =
    preset === "allTime"
      ? `desde ${format(start, "dd MMM yyyy", { locale: ptBR })}`
      : start.getMonth() === shownEnd.getMonth() && start.getFullYear() === shownEnd.getFullYear()
        ? `${format(start, "dd")} a ${format(shownEnd, "dd MMM", { locale: ptBR })}`
        : `${format(start, "dd MMM", { locale: ptBR })} a ${format(shownEnd, "dd MMM", { locale: ptBR })}`;
  // Com filtro ativo o subtítulo diz o que está filtrado.
  const filterParts = [
    filters.houseIds.length === 1
      ? houseDisplayName(houses.find((h) => h.id === filters.houseIds[0])?.name ?? "1 casa")
      : filters.houseIds.length > 1
        ? `${filters.houseIds.length} casas`
        : null,
    filters.sportIds.length === 1
      ? sports.find((s) => s.id === filters.sportIds[0])?.name
      : filters.sportIds.length > 1
        ? `${filters.sportIds.length} esportes`
        : null,
  ].filter(Boolean);
  const subtitle = [preset === "custom" ? null : periodName, range, ...filterParts].filter(Boolean).join(" · ");

  const profit = Number(metrics.totalProfit);
  const roi = Number(metrics.roi);
  const totalBets = Number(metrics.totalBets);
  const profitLabel = MOBILE_PERIODS.find((p) => p.value === preset)?.profitLabel ?? "Lucro no período";

  const onBar = (bar: Bar) => {
    setSelected(bar);
    if (bar.day && bar.bets > 0) setDay(bar.day);
  };

  return (
    <>
      <PullToRefreshIndicator distance={pull.distance} refreshing={pull.refreshing} />
      <div className="px-5 pt-6 pb-8">
        <header className="flex items-start gap-2 animate-rise stagger">
          <div className="min-w-0 flex-1">
            <h1 className="text-[32px] font-bold leading-tight tracking-tight">Início</h1>
            <p className="mt-0.5 truncate text-[15px] text-zinc-400">{subtitle}</p>
          </div>
          <Button variant="icon" onClick={() => setFiltersOpen(true)} aria-label="Filtrar início" className="relative">
            <SlidersHorizontal />
            {activeFilters > 0 && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-accent-text" aria-hidden="true" />}
          </Button>
          <AccessGlobe />
        </header>

        {/* Entrada em cascata, como o Início antigo: cada bloco um degrau. */}
        <section className="mt-7 animate-rise stagger" style={stagger(1)}>
          <p className="text-[15px] text-zinc-400">{profitLabel}</p>
          {/* Corre até o novo valor ao trocar Mensal/Anual, em vez de pular. */}
          <p className="mt-1 text-[44px] font-bold leading-none tracking-tight tabular-nums transition-colors duration-300" style={{ color: color(profit) }}>
            <AnimatedNumber value={profit} format={(v) => formatMoney(v, { signed: true })} />
          </p>
        </section>

        <div className="mt-7 flex gap-1 animate-rise stagger" style={stagger(2)} role="radiogroup" aria-label="Período">
          {MOBILE_PERIODS.map((p) => (
            <button
              key={p.value}
              type="button"
              role="radio"
              aria-checked={preset === p.value}
              onClick={() => {
                setSelected(null);
                onPresetChange(p.value);
              }}
              className={cn(
                "press h-10 flex-1 whitespace-nowrap rounded-full text-[15px] transition-colors",
                preset === p.value ? "bg-foreground/[0.08] font-semibold text-foreground" : "text-zinc-400",
              )}
            >
              {p.label}
            </button>
          ))}
        </div>

        <section className={cn("mt-8 animate-rise stagger transition-opacity duration-200", stale && "opacity-50")} style={stagger(3)}>
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <h2 className="text-lg font-semibold">{perDay ? "Dia a dia" : bars.length > 0 && bars[0].label.includes("/") ? "Semana a semana" : "Mês a mês"}</h2>
            <p className="truncate text-[13px] text-zinc-500 tabular-nums">
              {selected && !selected.day
                ? `${selected.title} · ${formatMoney(selected.profit, { signed: true })}`
                : perDay
                  ? "toque num dia para ver as apostas"
                  : "toque numa barra para ver o valor"}
            </p>
          </div>
          {bars.length > 0 ? (
            <DailyBars bars={bars} selected={selected?.key ?? null} onSelect={onBar} color={color} />
          ) : (
            <p className="py-10 text-center text-sm text-zinc-500">Nada apostado no período.</p>
          )}
        </section>

        <section className={cn("mt-9 animate-rise stagger transition-opacity duration-200", stale && "opacity-50")} style={stagger(4)}>
          <h2 className="mb-3 text-lg font-semibold">{RESUMO[preset]}</h2>
          <div className="grid grid-cols-2 gap-3">
            <SummaryCard label="ROI" value={formatPercent(roi, { signed: true })} hint="lucro ÷ apostado" color={color(roi)} />
            <SummaryCard
              label="Apostas"
              value={formatInt(totalBets)}
              hint={`${formatInt(Math.round(totalBets / elapsedDays))} por dia`}
            />
            <SummaryCard
              label="Apostado"
              value={formatMoney(Number(metrics.totalStaked), { cents: false })}
              hint={`média ${formatMoney(Number(metrics.averageStake), { cents: false })}`}
            />
            <SummaryCard
              label="Odd média"
              value={formatOdd(metrics.averageOdd, { decimals: 2 })}
              hint={`${formatInt(Number(metrics.pendingBets))} em aberto`}
            />
          </div>
        </section>
      </div>

      <DayDetail
        day={day}
        days={dailyData.filter((d) => d.totalBets > 0).map((d) => d.date.slice(0, 10))}
        filters={filters}
        colors={colors}
        onChange={(next) => {
          setDay(next);
          if (next) setSelected(bars.find((b) => b.day === next) ?? null);
        }}
      />

      <DashboardFiltersSheet
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        value={{ preset, ...filters }}
        onApply={onApplyFilters}
        firstBetDate={firstBetDate}
        houses={houses}
        sports={sports}
      />
    </>
  );
}
