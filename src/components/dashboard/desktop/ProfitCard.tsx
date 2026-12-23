import { useMemo, useState } from "react";
import { Area, CartesianGrid, ComposedChart, Line, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { DailySummaryPoint } from "@/api/routes/get-dashboard-daily";
import { formatDayMonth, formatMoney } from "@/lib/format";
import { groupByWeek } from "@/lib/chart-style";
import { DK_CARD } from "@/components/desktop/styles";
import { cn } from "@/lib/utils";
import { BankrollChart, type BankrollPoint } from "../BankrollChart";
import { ProfitBarChart } from "../ProfitBarChart";
import { ChartTooltipBox } from "../ChartTooltipBox";
import type { ChartPoint } from "./use-previous-period";

type Tab = "acumulado" | "dia" | "banca";

/** Altura da área do gráfico; o skeleton usa a mesma. */
export const PROFIT_PLOT_HEIGHT = 330;

const TICK = { fill: "var(--dk-text3)", fontSize: 12 } as const;

function axisMoney(value: number) {
  const abs = Math.abs(value);
  const text = abs >= 1000 ? `${(abs / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil` : abs.toLocaleString("pt-BR");
  return value < 0 ? `−${text}` : text;
}

/** Marcas redondas; um negativo pequeno não abre uma faixa inteira abaixo do zero. */
function axisScale(values: number[]) {
  const lo = Math.min(0, ...values);
  const hi = Math.max(0, ...values);
  const rough = Math.max(hi, -lo) / 4 || 1;
  const mag = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= rough)!;
  const first = lo < -step / 4 ? Math.floor(lo / step) : 0;
  const ticks: number[] = [];
  for (let i = first; i <= Math.ceil(hi / step); i++) ticks.push(i * step);
  return { ticks, domain: [Math.min(lo, ticks[0]), ticks[ticks.length - 1]] as [number, number] };
}

function Legend({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1.5 text-xs text-ink2">
      <span className="h-0.5 w-3 rounded-full" style={{ background: color }} aria-hidden="true" />
      {children}
    </span>
  );
}

function Cumulative({ points, legend }: { points: ChartPoint[]; legend: { current: string; previous: string } | null }) {
  const n = points.length;
  const last = points[n - 1];
  const step = Math.max(1, Math.round((n - 1) / 7));
  const ticks = points.map((p) => p.date).filter((_, i) => i % step === 0);
  const hasPrevious = points.some((p) => p.previous !== null);
  const scale = axisScale(points.flatMap((p) => (p.previous === null ? [p.total] : [p.total, p.previous])));
  return (
    <div style={{ height: PROFIT_PLOT_HEIGHT }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={points} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="dk-profit-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" style={{ stopColor: "var(--dk-area)" }} />
              <stop offset="100%" style={{ stopColor: "var(--dk-area)", stopOpacity: 0 }} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--dk-line)" />
          <YAxis width={52} domain={scale.domain} ticks={scale.ticks} axisLine={false} tickLine={false} tick={TICK} tickFormatter={axisMoney} />
          <XAxis
            dataKey="date"
            ticks={ticks}
            interval="preserveStartEnd"
            tickLine={false}
            axisLine={false}
            tick={TICK}
            tickMargin={10}
            tickFormatter={(v) => format(parseISO(v), "d MMM", { locale: ptBR })}
          />
          <ReferenceLine y={0} stroke="var(--dk-line)" />
          <Tooltip
            isAnimationActive={false}
            cursor={{ stroke: "var(--color-text)", strokeOpacity: 0.18 }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const p = payload[0].payload as ChartPoint;
              return (
                <ChartTooltipBox
                  title={formatDayMonth(p.date)}
                  rows={[
                    { label: "No dia", value: formatMoney(p.day, { signed: true }) },
                    { label: "Acumulado", value: formatMoney(p.total, { signed: true }) },
                    ...(p.previous !== null && legend ? [{ label: legend.previous, value: formatMoney(p.previous, { signed: true }) }] : []),
                  ]}
                />
              );
            }}
          />
          <Area
            type="linear"
            dataKey="total"
            stroke="var(--color-accent-text)"
            strokeWidth={2}
            fill="url(#dk-profit-area)"
            baseValue={0}
            activeDot={{ r: 4, fill: "var(--color-accent-text)", stroke: "rgb(var(--rgb-surface))", strokeWidth: 2 }}
            isAnimationActive={false}
          />
          {hasPrevious && (
            <Line type="linear" dataKey="previous" stroke="var(--dk-prev)" strokeWidth={1.5} strokeDasharray="4 4" dot={false} activeDot={false} isAnimationActive={false} />
          )}
          {last && <ReferenceDot x={last.date} y={last.total} r={5} fill="var(--color-accent-text)" stroke="rgb(var(--rgb-surface))" strokeWidth={2} />}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Gráfico principal: acumulado (com o anterior tracejado), por dia e banca. */
export function ProfitCard({
  points,
  legend,
  dailyData,
  bankroll,
  filtered,
  onWiden,
}: {
  points: ChartPoint[];
  legend: { current: string; previous: string } | null;
  dailyData: DailySummaryPoint[];
  bankroll: BankrollPoint[];
  /** Recorte por casa/esporte ligado: a banca segue sendo o total. */
  filtered: boolean;
  /** Ampliar para 60 dias, quando o período está vazio. */
  onWiden?: () => void;
}) {
  const [tab, setTab] = useState<Tab>("acumulado");
  const weekly = dailyData.length > 31;
  const bars = useMemo(() => groupByWeek(dailyData), [dailyData]);
  const options: { value: Tab; label: string }[] = [
    { value: "acumulado", label: "Acumulado" },
    { value: "dia", label: weekly ? "Por semana" : "Por dia" },
    { value: "banca", label: "Banca" },
  ];
  const title = tab === "acumulado" ? "Lucro acumulado" : tab === "banca" ? "Banca" : weekly ? "Lucro por semana" : "Lucro por dia";
  const hasPrevious = points.some((p) => p.previous !== null);
  const first = bankroll[0];
  const final = bankroll[bankroll.length - 1];

  const empty = (text: string, widen?: boolean) => (
    <div className="flex flex-col items-center justify-center gap-2 text-center" style={{ height: PROFIT_PLOT_HEIGHT }}>
      <p className="text-[13px] text-ink2">{text}</p>
      {widen && onWiden && (
        <button type="button" onClick={onWiden} className="text-[13px] font-medium text-accent-text hover:underline">
          Ampliar para 60 dias
        </button>
      )}
    </div>
  );

  return (
    <section className={cn(DK_CARD, "p-6 pb-4")} aria-label={title}>
      <div className="mb-4 flex min-h-[30px] items-center gap-4">
        <h2 className="text-[15px] font-semibold">{title}</h2>
        {tab === "acumulado" && legend && hasPrevious && (
          <>
            <Legend color="var(--color-accent-text)">{legend.current}</Legend>
            <Legend color="var(--dk-prev)">{legend.previous}</Legend>
          </>
        )}
        {tab === "banca" && first && (
          <span className="text-xs tabular-nums text-ink2">
            {filtered && "Todas as casas · "}
            {formatMoney(first.balance, { cents: false })} → {formatMoney(final.balance, { cents: false })}
          </span>
        )}
        <div role="group" aria-label="Gráfico" className="ml-auto flex gap-0.5 rounded-md border border-line p-0.5">
          {options.map((o) => (
            <button
              key={o.value}
              type="button"
              aria-pressed={tab === o.value}
              onClick={() => setTab(o.value)}
              className={cn(
                "h-[26px] rounded-md px-2.5 text-xs transition-colors",
                tab === o.value ? "bg-surface2 text-foreground" : "text-ink2 hover:text-foreground",
              )}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>

      {tab === "banca" ? (
        bankroll.length ? <BankrollChart data={bankroll} height={PROFIT_PLOT_HEIGHT} /> : empty("Sem movimentação nas casas no período.")
      ) : !dailyData.length ? (
        empty("Nenhuma aposta liquidada no período. Experimente ampliar as datas.", true)
      ) : tab === "acumulado" ? (
        <Cumulative points={points} legend={legend} />
      ) : (
        <ProfitBarChart data={bars} height={PROFIT_PLOT_HEIGHT} semanal={weekly} tooltip />
      )}
    </section>
  );
}
