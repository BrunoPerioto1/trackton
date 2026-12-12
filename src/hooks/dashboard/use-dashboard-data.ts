// src/hooks/dashboard/use-dashboard-data.ts
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { differenceInCalendarDays, format, parseISO, subDays } from "date-fns";
import { type DashboardMetrics } from "@/api/routes/get-dashboard-metrics";
import { getDashboardMetricsComparison } from "@/api/routes/get-dashboard-metrics-comparison";
import { getDashboardDailySummary } from "@/api/routes/get-dashboard-daily";

interface Params {
  houseIds?: number[];
  sportIds?: number[];
  startDate: string;
  endDate: string;
}

const emptyMetrics: DashboardMetrics = {
  totalBets: 0,
  settledBets: 0,
  wonBets: 0,
  lostBets: 0,
  pendingBets: 0,
  canceledBets: 0,
  totalStaked: 0,
  settledStake: 0,
  averageStake: 0,
  averageOdd: 0,
  totalProfit: 0,
  roi: 0,
  hitRate: 0,
  biggestWin: 0,
  biggestLoss: 0,
  streak: 0,
  maxDrawdown: 0,
};

// Período imediatamente anterior, com a mesma duração do período selecionado —
// é o que os KPIs usam pra mostrar "vs. período anterior".
function previousRange(startDate: string, endDate: string) {
  const start = parseISO(startDate);
  const end = parseISO(endDate);
  const days = differenceInCalendarDays(end, start) + 1;
  return {
    startDate: format(subDays(start, days), "yyyy-MM-dd"),
    endDate: format(subDays(start, 1), "yyyy-MM-dd"),
  };
}

export function useDashboardData(filters: Params) {
  const { houseIds = [], sportIds = [], startDate, endDate } = filters;

  // A chave é montada a partir dos VALORES, não do objeto `filters`. Isso
  // importa: o useDashboardFilters chama setFiltersState na montagem para
  // aplicar o preset salvo, gerando um objeto novo com o mesmo conteúdo. Com
  // dependência de objeto isso disparava um segundo par de requisições
  // idêntico ao primeiro; com chave por valor, o react-query reconhece a
  // mesma query e serve do cache.
  // Sem recorte a chave segue `null` na primeira posição: a série da banca
  // (use-bankroll-series) reaproveita o mesmo cache do daily-summary.
  const scope = houseIds.length || sportIds.length ? `${houseIds.join(",")}|${sportIds.join(",")}` : null;
  const key = [scope, startDate, endDate] as const;

  // Os KPIs não mostram mais o "vs. anterior", mas é este endpoint que devolve
  // as métricas do período (`current`); o `previous` que vem junto fica sem uso.
  const comparison = useQuery({
    queryKey: ["dashboard", "metrics-comparison", ...key],
    queryFn: () => {
      const prev = previousRange(startDate, endDate);
      return getDashboardMetricsComparison({
        houseIds,
        sportIds,
        startDate,
        endDate,
        previousStartDate: prev.startDate,
        previousEndDate: prev.endDate,
      });
    },
    enabled: Boolean(startDate && endDate),
    // Trocar o período mantém os números na tela até os novos chegarem, em
    // vez de voltar a tela inteira pro esqueleto.
    placeholderData: keepPreviousData,
  });

  const daily = useQuery({
    queryKey: ["dashboard", "daily-summary", ...key],
    queryFn: () =>
      getDashboardDailySummary({ houseIds, sportIds, startDate, endDate }),
    enabled: Boolean(startDate && endDate),
    placeholderData: keepPreviousData,
  });

  return {
    // Mesmo fallback do comportamento anterior, que engolia o erro da
    // comparação e caía em métricas zeradas em vez de quebrar a tela.
    metrics: comparison.data?.current ?? emptyMetrics,
    dailyData: daily.data ?? [],
    loading: comparison.isPending || daily.isPending,
    /** Mostrando o período anterior enquanto o novo carrega. */
    stale: comparison.isPlaceholderData || daily.isPlaceholderData,
    error: comparison.isError || daily.isError,
    reload: () => {
      void comparison.refetch();
      void daily.refetch();
    },
  };
}
