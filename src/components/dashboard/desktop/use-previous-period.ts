import { useQuery } from "@tanstack/react-query";
import { addDays, differenceInCalendarDays, eachDayOfInterval, endOfMonth, format, getDate, parseISO, startOfMonth, subDays, subMonths } from "date-fns";
import { ptBR } from "date-fns/locale";
import { getDashboardDailySummary, type DailySummaryPoint } from "@/api/routes/get-dashboard-daily";
import type { DatePreset } from "@/hooks/dashboard/use-dashboard-filters";

const iso = (date: Date) => format(date, "yyyy-MM-dd");
const monthName = (date: Date) => format(date, "MMMM", { locale: ptBR });
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export interface ChartPoint {
  date: string;
  day: number;
  total: number;
  previous: number | null;
}

interface Filters {
  startDate: string;
  endDate: string;
  houseIds: number[];
  sportIds: number[];
}

/** O período com que comparar: o mês anterior, ou o trecho de mesmo tamanho. */
function previousOf(startDate: string, endDate: string, preset: DatePreset) {
  if (preset === "allTime") return null;
  const start = parseISO(startDate);
  if (preset === "currentMonth" || preset === "lastMonth") {
    const prevStart = startOfMonth(subMonths(start, 1));
    let prevEnd = endOfMonth(prevStart);
    // Mês em andamento compara até o mesmo dia do mês passado.
    const today = new Date();
    if (endDate > iso(today)) {
      const sameDay = addDays(prevStart, getDate(today) - 1);
      if (sameDay < prevEnd) prevEnd = sameDay;
    }
    return { startDate: iso(prevStart), endDate: iso(prevEnd), label: monthName(prevStart), current: monthName(start) };
  }
  const days = differenceInCalendarDays(parseISO(endDate), start) + 1;
  return { startDate: iso(subDays(start, days)), endDate: iso(subDays(start, 1)), label: "período anterior", current: "período" };
}

/** Série do período dia a dia (até hoje), com o acumulado do anterior ao lado. */
export function usePreviousPeriod(filters: Filters, preset: DatePreset, dailyData: DailySummaryPoint[]) {
  const { startDate, endDate, houseIds, sportIds } = filters;
  const prev = startDate && endDate ? previousOf(startDate, endDate, preset) : null;
  const scope = houseIds.length || sportIds.length ? `${houseIds.join(",")}|${sportIds.join(",")}` : null;
  const query = useQuery({
    queryKey: ["dashboard", "daily-summary", scope, prev?.startDate, prev?.endDate],
    queryFn: () => getDashboardDailySummary({ houseIds, sportIds, startDate: prev!.startDate, endDate: prev!.endDate }),
    enabled: !!prev,
  });

  const today = iso(new Date());
  const until = endDate > today && startDate <= today ? today : endDate;
  const byDay = new Map(dailyData.map((d) => [d.date, d.profitDay]));
  const prevByDay = new Map((query.data ?? []).map((d) => [d.date, d.profitDay]));
  const prevDays =
    prev && query.data?.length ? eachDayOfInterval({ start: parseISO(prev.startDate), end: parseISO(prev.endDate) }) : [];

  let total = 0;
  let before = 0;
  const points: ChartPoint[] =
    startDate && until >= startDate
      ? eachDayOfInterval({ start: parseISO(startDate), end: parseISO(until) }).map((date, i) => {
          const day = byDay.get(iso(date)) ?? 0;
          total += day;
          const prevDate = prevDays[i];
          if (prevDate) before += prevByDay.get(iso(prevDate)) ?? 0;
          return { date: iso(date), day, total, previous: prevDate ? before : null };
        })
      : [];

  const hasPrevious = prevDays.length > 0;
  const previousTotal = [...prevByDay.values()].reduce((sum, v) => sum + v, 0);
  return {
    points,
    comparison: hasPrevious && prev ? { previous: previousTotal, label: prev.label } : null,
    legend: prev ? { current: capital(prev.current), previous: capital(prev.label) } : null,
  };
}
