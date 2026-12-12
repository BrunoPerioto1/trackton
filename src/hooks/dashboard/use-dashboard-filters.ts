import { useEffect, useState } from "react";
import { endOfMonth, format, startOfMonth } from "date-fns";
import { getDashboardDateRange } from "@/api/routes/get-dashboard-daterange";
import { presetRange } from "@/lib/dashboard-periods";

export type DatePreset = "7d" | "14d" | "currentMonth" | "lastMonth" | "60d" | "90d" | "year" | "allTime" | "custom";

const PRESET_KEY = "dashboard_date_preset";

interface Filters {
  houseIds: number[];
  sportIds: number[];
  startDate: string;
  endDate: string;
}

export function useDashboardFilters() {
  const validPresets: DatePreset[] = ["7d", "14d", "currentMonth", "lastMonth", "60d", "90d", "year", "allTime", "custom"];
  const [preset, setPresetState] = useState<DatePreset>(() => {
    const stored = localStorage.getItem(PRESET_KEY) as DatePreset | null;
    return stored && validPresets.includes(stored) ? stored : "currentMonth";
  });
  const [lastBetDate, setLastBetDate] = useState<string | null>(null);
  const [firstBetDate, setFirstBetDate] = useState<string | null>(null);
  const [hasNoBets, setHasNoBets] = useState(false);
  const [ready, setReady] = useState(false);

  const [filters, setFiltersState] = useState<Filters>({
    houseIds: [],
    sportIds: [],
    startDate: format(startOfMonth(new Date()), "yyyy-MM-dd"),
    endDate: format(endOfMonth(new Date()), "yyyy-MM-dd"),
  });

  useEffect(() => {
    getDashboardDateRange()
      .then(({ firstBetDate, lastBetDate }) => {
        setFirstBetDate(firstBetDate);
        setLastBetDate(lastBetDate);
        setHasNoBets(!lastBetDate);
        applyPreset(preset, firstBetDate);
      })
      .catch(() => {
        applyPreset(preset);
      })
      .finally(() => setReady(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // firstDate: passado direto pelo fetch inicial, quando o estado firstBetDate
  // ainda não foi comitado (setState é assíncrono).
  function applyPreset(p: DatePreset, firstDate?: string | null) {
    if (p === "custom") return;
    const { from, to } = presetRange(p, firstDate ?? firstBetDate);
    setFiltersState((prev) => ({ ...prev, startDate: from, endDate: to }));
  }

  const setPreset = (p: DatePreset) => {
    setPresetState(p);
    localStorage.setItem(PRESET_KEY, p);
    applyPreset(p);
  };

  const setCustomRange = (startDate: string, endDate: string) => {
    setPresetState("custom");
    localStorage.setItem(PRESET_KEY, "custom");
    setFiltersState((prev) => ({ ...prev, startDate, endDate }));
  };

  // Recorte por casa/esporte vale só enquanto a tela está aberta: um filtro
  // esquecido de ontem faria o dashboard mostrar um lucro que não é o total.
  const setHouseIds = (houseIds: number[]) => {
    setFiltersState((prev) => ({ ...prev, houseIds }));
  };

  const setSportIds = (sportIds: number[]) => {
    setFiltersState((prev) => ({ ...prev, sportIds }));
  };

  return {
    filters,
    preset,
    setPreset,
    setCustomRange,
    setHouseIds,
    setSportIds,
    firstBetDate,
    lastBetDate,
    hasNoBets,
    ready,
  };
}
