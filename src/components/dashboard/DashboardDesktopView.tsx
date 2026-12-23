import { useState } from "react";
import { format } from "date-fns";
import type { DashboardMetrics } from "@/api/routes/get-dashboard-metrics";
import type { DailySummaryPoint } from "@/api/routes/get-dashboard-daily";
import type { DatePreset } from "@/hooks/dashboard/use-dashboard-filters";
import { useDashboardKpis } from "@/hooks/dashboard/use-dashboard-kpis";
import { KpiPicker } from "./desktop/KpiPicker";
import { KpiStrip } from "./desktop/KpiStrip";
import { ProfitCard } from "./desktop/ProfitCard";
import { CalendarCard } from "./desktop/CalendarCard";
import { DayCard } from "./desktop/DayCard";
import { usePreviousPeriod } from "./desktop/use-previous-period";

interface DashboardDesktopViewProps {
  filters: { startDate: string; endDate: string; houseIds: number[]; sportIds: number[] };
  preset: DatePreset;
  metrics: DashboardMetrics;
  dailyData: DailySummaryPoint[];
  onPresetChange: (preset: DatePreset) => void;
}

/** Faixa de KPIs, gráfico na largura toda e, embaixo, calendário e o dia marcado. */
export function DashboardDesktopView({ filters, preset, metrics, dailyData, onPresetChange }: DashboardDesktopViewProps) {
  const { preferences, bankrollPoints, input } = useDashboardKpis(filters, metrics);
  const colors = preferences.performanceColors;
  const { points, comparison, legend } = usePreviousPeriod(filters, preset, dailyData);

  // Sem clique, o dia é hoje; sem aposta hoje, o último dia com aposta.
  const [picked, setPicked] = useState<string | null>(null);
  const today = format(new Date(), "yyyy-MM-dd");
  const days = dailyData.filter((d) => d.totalBets > 0 && d.date <= today).map((d) => d.date);
  const day =
    picked && dailyData.some((d) => d.date === picked)
      ? picked
      : days.includes(today) ? today : (days[days.length - 1] ?? today);

  return (
    <div className="space-y-6 animate-fade-in">
      <KpiStrip
        input={input}
        preferences={preferences}
        daysWithBets={dailyData.filter((d) => d.totalBets > 0).length}
        comparison={comparison}
        action={<KpiPicker />}
      />
      <ProfitCard
        points={points}
        legend={legend}
        dailyData={dailyData}
        bankroll={bankrollPoints}
        filtered={filters.houseIds.length > 0 || filters.sportIds.length > 0}
        onWiden={preset !== "60d" && preset !== "allTime" ? () => onPresetChange("60d") : undefined}
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.34fr)_minmax(0,1fr)]">
        <CalendarCard
          dailyData={dailyData}
          startDate={filters.startDate}
          endDate={filters.endDate}
          colors={colors}
          selected={day}
          onSelect={setPicked}
        />
        <DayCard day={day} houseIds={filters.houseIds} sportIds={filters.sportIds} colors={colors} />
      </div>
    </div>
  );
}
