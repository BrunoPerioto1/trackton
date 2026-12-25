import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { differenceInCalendarDays, format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ArrowRight } from "@phosphor-icons/react";
import { getBets, ResultIdEnum, type BetItem } from "@/api/routes/get-bets";
import { outcomeOf, type Outcome } from "@/lib/bet-outcome";
import { performanceColor, type DashboardPreferences } from "@/lib/dashboard-preferences";
import { marketText } from "@/lib/bet-legs";
import { formatMoney, formatPercent } from "@/lib/format";
import { DK_CARD } from "@/components/desktop/styles";
import { DeskError } from "@/components/desktop/kit";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export const DAY_ROWS = 5;

const OUTCOME_TABS: { key: Outcome; label: string }[] = [
  { key: "green", label: "Ganhas" },
  { key: "red", label: "Perdidas" },
  { key: "pending", label: "Abertas" },
  { key: "void", label: "Devolvidas" },
];

function dayTitle(day: string) {
  const date = parseISO(day);
  const ago = differenceInCalendarDays(new Date(), date);
  const short = format(date, "d MMM", { locale: ptBR });
  if (ago === 0) return `Hoje, ${short}`;
  if (ago === 1) return `Ontem, ${short}`;
  const week = format(date, "EEE", { locale: ptBR }).replace(".", "");
  return `${week.charAt(0).toUpperCase()}${week.slice(1)}, ${short}`;
}

export function DayRowsSkeleton() {
  return (
    <>
      <div className="mb-1 flex h-7 gap-1">
        {[64, 72, 76].map((width, i) => <Skeleton key={width} className="h-7 rounded-md" style={{ width }} delay={i * 40} />)}
      </div>
      <div className="divide-y divide-line">
        {Array.from({ length: DAY_ROWS }, (_, i) => (
          <div key={i} className="flex h-[53px] items-center justify-between gap-3">
            <div className="space-y-2">
              <Skeleton className="h-3.5 w-40" delay={i * 60} />
              <Skeleton className="h-3 w-28" delay={i * 60 + 30} />
            </div>
            <Skeleton className="h-3.5 w-16" delay={i * 60} />
          </div>
        ))}
      </div>
    </>
  );
}

function Result({ bet, colors }: { bet: BetItem; colors: DashboardPreferences["performanceColors"] }) {
  const profit = Number(bet.profit ?? 0);
  if (bet.resultId === ResultIdEnum.PENDING) return <span className="font-medium text-accent-text">aberta</span>;
  if (profit === 0) return <span className="text-ink3">devolvida</span>;
  return <span className="font-semibold" style={{ color: performanceColor(profit, colors) }}>{formatMoney(profit, { signed: true })}</span>;
}

/** As apostas do dia marcado no calendário, ao lado dele. */
export function DayCard({
  day,
  houseIds,
  sportIds,
  colors,
}: {
  day: string;
  houseIds: number[];
  sportIds: number[];
  colors: DashboardPreferences["performanceColors"];
}) {
  // Mesma chave e recorte do DayDetail (celular): o cache é um só.
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["dashboard", "day-bets", day, houseIds.join(","), sportIds.join(",")],
    queryFn: () => getBets({ startDate: day, endDate: day, houseIds, sportIds, perPage: 200 }),
  });
  const bets = data?.data ?? [];
  const count = data?.total ?? bets.length;
  const counts: Record<Outcome, number> = { green: 0, red: 0, pending: 0, void: 0 };
  let total = 0;
  let staked = 0;
  let settled = 0;
  for (const bet of bets) {
    counts[outcomeOf(bet)] += 1;
    total += Number(bet.profit ?? 0);
    staked += Number(bet.stake);
    if (bet.resultId !== ResultIdEnum.PENDING) settled += Number(bet.stake);
  }

  // O filtro vale só pro dia em que foi escolhido, e enquanto houver aposta nele.
  const [picked, setPicked] = useState<{ day: string; key: Outcome } | null>(null);
  const tab = picked?.day === day && counts[picked.key] > 0 ? picked.key : null;
  const shown = tab ? bets.filter((bet) => outcomeOf(bet) === tab) : bets;
  const tabs = [
    { key: null, label: "Todas", n: count },
    ...OUTCOME_TABS.filter((o) => counts[o.key] > 0).map((o) => ({ ...o, n: counts[o.key] })),
  ];

  const params = new URLSearchParams({ de: day, ate: day });
  if (houseIds.length) params.set("houseId", houseIds.join(","));
  if (sportIds.length) params.set("sportId", sportIds.join(","));

  return (
    <section className={cn(DK_CARD, "flex min-w-0 flex-col p-6 pb-5 pt-5")} aria-label={dayTitle(day)}>
      <div className="mb-2 flex h-7 items-center gap-3">
        <h2 className="whitespace-nowrap text-[15px] font-semibold">{dayTitle(day)}</h2>
        {!isPending && !isError && (
          <>
            <span className="truncate text-xs text-ink3">{count} {count === 1 ? "aposta" : "apostas"}</span>
            <span className="ml-auto whitespace-nowrap text-[15px] font-semibold tabular-nums" style={{ color: performanceColor(total, colors) }}>
              {formatMoney(total, { signed: true })}
            </span>
          </>
        )}
      </div>

      {isError ? (
        <DeskError bare onRetry={() => void refetch()} />
      ) : isPending ? (
        <DayRowsSkeleton />
      ) : bets.length === 0 ? (
        <p className="flex flex-1 items-center justify-center text-[13px] text-ink2">Nenhuma aposta neste dia.</p>
      ) : (
        <>
          <div className="-ml-2 mb-1 flex h-7 gap-1 overflow-x-auto [scrollbar-width:none]" role="group" aria-label="Filtrar por resultado">
            {tabs.map(({ key, label, n }) => (
              <button
                key={label}
                type="button"
                aria-pressed={tab === key}
                onClick={() => setPicked(key && { day, key })}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-md px-2 text-xs font-medium transition-colors",
                  tab === key ? "bg-surface2 text-foreground" : "text-ink2 hover:text-foreground",
                )}
              >
                {label} <span className="tabular-nums text-ink3">{n}</span>
              </button>
            ))}
          </div>
          {/* Altura da lista cheia: filtrar não encolhe o card. */}
          <ul className="divide-y divide-line" style={{ minHeight: Math.min(bets.length, DAY_ROWS) * 53 }}>
            {shown.slice(0, DAY_ROWS).map((bet) => (
              <li key={bet.id} className="flex h-[53px] items-center gap-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium leading-5">{marketText(bet)}</span>
                  <span className="block truncate text-xs leading-4 text-ink3">{[bet.game, bet.houseName].filter(Boolean).join(" · ")}</span>
                </span>
                <span className="shrink-0 text-sm tabular-nums">
                  <Result bet={bet} colors={colors} />
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      {!isPending && !isError && bets.length > 0 && (
        <div className="mt-auto flex items-center justify-between gap-3 pt-3">
          <Link to={`/bets?${params}`} className="flex items-center gap-1.5 text-[13px] font-medium text-accent-text hover:underline">
            {count === 1 ? "Ver a aposta" : `Ver as ${count} apostas`} <ArrowRight size={14} />
          </Link>
          <span className="truncate text-xs tabular-nums text-ink3">
            {settled > 0 && `ROI ${formatPercent(total / settled, { signed: true })} · `}
            {formatMoney(staked, { cents: "auto" })} apostado
          </span>
        </div>
      )}
    </section>
  );
}
