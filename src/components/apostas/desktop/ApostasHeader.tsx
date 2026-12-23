import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarBlank, MagnifyingGlass, Plus, X } from "@phosphor-icons/react";
import { PeriodPopover } from "@/components/dashboard/PeriodPopover";
import { HouseMultiSelect } from "@/components/house/HouseMultiSelect";
import { StatusMultiSelect } from "../StatusMultiSelect";
import { DK_CONTROL, DK_PRIMARY } from "@/components/desktop/styles";
import { useSports } from "@/hooks/queries/use-sports";
import type { useApostasFilters } from "@/hooks/apostas/use-apostas-filters";
import type { DatePreset } from "@/hooks/dashboard/use-dashboard-filters";
import { ORIGIN_OPTIONS } from "@/lib/bet-origin";
import { PERIOD_OPTIONS, presetRange, type SheetPreset } from "@/lib/dashboard-periods";
import { defaultPeriod } from "@/types/apostas-filters";
import { cn } from "@/lib/utils";

// Na lista de apostas "Tudo" é sem recorte de data (inclui jogo futuro), não
// "da primeira aposta até hoje" como no dashboard.
function rangeFor(preset: SheetPreset): { from: string; to: string } {
  return preset === "allTime" ? { from: "", to: "" } : presetRange(preset, null);
}

function presetFor(from: string, to: string): DatePreset {
  const match = PERIOD_OPTIONS.find((opt) => {
    const r = rangeFor(opt.value);
    return r.from === from && r.to === to;
  });
  return match?.value ?? "custom";
}

// "1 a 22 dez" no mesmo mês, "28 set a 5 out" entre meses.
function rangeLabel(from: string, to: string): string {
  const day = (d: string) => format(parseISO(d), "d");
  const dayMonth = (d: string) => format(parseISO(d), "d MMM", { locale: ptBR });
  if (!from && !to) return "Tudo";
  if (from && to) return `${from.slice(0, 7) === to.slice(0, 7) ? day(from) : dayMonth(from)} a ${dayMonth(to)}`;
  return from ? `De ${dayMonth(from)}` : `Até ${dayMonth(to)}`;
}

/** Filtros na mesma linha do título. O Status também é o que as abas mudam. */
export function ApostasHeader({
  filters,
  houses,
  onNew,
}: {
  filters: ReturnType<typeof useApostasFilters>;
  houses: { id: number; name: string }[];
  onNew: () => void;
}) {
  const sports = useSports();
  // "Limpar" só com algo fora do padrão (o período de abertura é dia 1 a hoje).
  const dirty = filters.activeMobileFilterCount > 0 || filters.searchTerm !== "";
  const reset = () => {
    const period = defaultPeriod();
    filters.clearFilters();
    filters.setDateRange(period.from, period.to);
  };

  return (
    <>
      {dirty && (
        <button type="button" onClick={reset} className="flex h-[34px] shrink-0 items-center gap-1.5 px-2 text-[13px] text-ink2 hover:text-foreground">
          <X size={13} /> Limpar
        </button>
      )}
      <label className={cn(DK_CONTROL, "w-[210px] cursor-text focus-within:border-accent hover:bg-transparent")}>
        <MagnifyingGlass size={14} className="shrink-0 text-ink3" />
        <input
          value={filters.searchTerm}
          onChange={(e) => filters.setSearch(e.target.value)}
          placeholder="Jogo, mercado ou casa"
          aria-label="Buscar apostas"
          className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-ink3"
        />
      </label>
      <PeriodPopover
        preset={presetFor(filters.startDate, filters.endDate)}
        firstBetDate={null}
        from={filters.startDate}
        to={filters.endDate}
        onSelect={(preset) => {
          if (preset === "custom") return;
          const range = rangeFor(preset as SheetPreset);
          filters.setDateRange(range.from, range.to);
        }}
        onCustomRange={filters.setDateRange}
        icon={<CalendarBlank size={14} className="text-ink2" />}
        label={rangeLabel(filters.startDate, filters.endDate)}
        align="end"
        className={DK_CONTROL}
      />
      <StatusMultiSelect label="" allLabel="Status" selected={filters.statusFilter} onChange={filters.setStatus} className={cn(DK_CONTROL, "max-w-[150px]")} />
      <HouseMultiSelect label="" allLabel="Casas" houses={houses} selected={filters.houseIds} onChange={filters.setHouses} className={cn(DK_CONTROL, "max-w-[160px]")} />
      <HouseMultiSelect label="" allLabel="Esportes" noun={["esporte", "esportes"]} houses={sports} selected={filters.sportIds} onChange={filters.setSports} className={cn(DK_CONTROL, "max-w-[160px]")} />
      <StatusMultiSelect
        label=""
        sectionTitle="Origem"
        allLabel="Origem"
        noun={["origem", "origens"]}
        options={ORIGIN_OPTIONS}
        selected={filters.origins}
        onChange={filters.setOrigins}
        className={cn(DK_CONTROL, "max-w-[170px]")}
        // Aposta sem jogo casado não tem horário nem placar automático.
        extra={{ section: "Jogo", label: "Sem jogo identificado", checked: filters.unmatched, onToggle: () => filters.setUnmatched(!filters.unmatched) }}
      />
      <button type="button" onClick={onNew} className={DK_PRIMARY}>
        <Plus size={14} weight="bold" /> Nova aposta
      </button>
    </>
  );
}
