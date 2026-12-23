import type { ReactNode } from "react";
import { performanceColor, DASHBOARD_KPI_REGISTRY, type DashboardPreferences, type KpiId } from "@/lib/dashboard-preferences";
import { kpiValues, type KpiInput } from "@/lib/dashboard-kpi-values";
import { formatInt, formatMoney, formatPercent } from "@/lib/format";
import { DK_CARD } from "@/components/desktop/styles";
import { cn } from "@/lib/utils";

/** Comparação do lucro com o período anterior ("29,7% acima de novembro"). */
export interface ProfitComparison {
  previous: number;
  label: string;
}

/** Linha de contexto embaixo de cada número; vazia quando não há o que dizer. */
function hintOf(id: KpiId, input: KpiInput, daysWithBets: number, comparison: ProfitComparison | null): string {
  const m = input.metrics;
  switch (id) {
    case "profit": {
      if (!comparison) return "";
      const profit = Number(m.totalProfit);
      // Porcentagem sobre base zero ou negativa não diz nada: mostra o valor.
      if (comparison.previous <= 0) return `${formatMoney(comparison.previous, { signed: true })} em ${comparison.label}`;
      const change = profit / comparison.previous - 1;
      return `${change >= 0 ? "↑" : "↓"} ${formatPercent(Math.abs(change))} ${change >= 0 ? "acima" : "abaixo"} de ${comparison.label}`;
    }
    case "roi":
      return "lucro ÷ apostado";
    case "totalStaked":
      return `média ${formatMoney(Number(m.averageStake), { cents: false })}`;
    case "bets":
      return `${formatInt(m.pendingBets)} em aberto`;
    case "averageOdd": {
      if (!daysWithBets) return "";
      const perDay = Math.round(Number(m.totalBets) / daysWithBets);
      return `${formatInt(perDay)} ${perDay === 1 ? "aposta" : "apostas"} por dia`;
    }
    case "bankroll":
      return "saldo nas casas";
    case "hitRate":
      return `${formatInt(m.wonBets)} V · ${formatInt(m.lostBets)} D`;
    case "units":
      return input.stake > 0 ? `1 U = ${formatMoney(input.stake / 100)}` : "defina a banca";
    case "averageStake":
      return "por aposta";
    case "totalReturn":
      return "apostado + lucro";
    default:
      return "";
  }
}

/**
 * Os KPIs escolhidos em Configurações numa faixa única de 112px: o primeiro é
 * o principal (maior, mais largo), os outros dividem o resto.
 */
export function KpiStrip({
  input,
  preferences,
  daysWithBets,
  comparison,
  action,
}: {
  input: KpiInput;
  preferences: DashboardPreferences;
  daysWithBets: number;
  comparison: ProfitComparison | null;
  /** Botão no canto da faixa (escolher os indicadores). */
  action?: ReactNode;
}) {
  const values = kpiValues(input);
  const visible = preferences.kpis.filter((kpi) => kpi.visible);

  return (
    <div
      className={cn(DK_CARD, "relative grid h-28 divide-x divide-line")}
      style={{ gridTemplateColumns: `minmax(0,1.68fr) repeat(${visible.length - 1}, minmax(0,1fr))` }}
    >
      {visible.map((kpi, index) => {
        const meta = DASHBOARD_KPI_REGISTRY[kpi.id];
        const data = values[kpi.id];
        const main = index === 0;
        // Lucro com centavos aqui; o ROI fica sem o "+" e sem cor.
        const value =
          kpi.id === "profit"
            ? formatMoney(Number(input.metrics.totalProfit), { signed: true })
            : kpi.id === "roi"
              ? formatPercent(input.metrics.roi)
              : data.value;
        const color =
          meta.semanticType === "performance" && kpi.id !== "roi"
            ? performanceColor(data.signed ?? null, preferences.performanceColors)
            : undefined;
        const hint = hintOf(kpi.id, input, daysWithBets, comparison);
        return (
          <div key={kpi.id} className="flex min-w-0 flex-col justify-center px-[23px]">
            <span className={cn("truncate text-[13px] text-ink2", action && index === visible.length - 1 && "pr-4")}>{kpi.id === "profit" ? "Lucro líquido" : meta.label}</span>
            <span
              className={cn(
                "mt-1.5 truncate font-semibold tabular-nums tracking-[-0.01em]",
                main ? "text-[30px] leading-9" : "text-[22px] leading-9",
              )}
              style={{ color }}
              title={value}
            >
              {value}
            </span>
            <span className="mt-1 h-4 truncate text-xs leading-4 text-ink3">{hint}</span>
          </div>
        );
      })}
      {/* border-l-0: o divide-x não pode riscar o botão. */}
      {action && <div className="absolute right-2 top-2 !border-l-0">{action}</div>}
    </div>
  );
}
