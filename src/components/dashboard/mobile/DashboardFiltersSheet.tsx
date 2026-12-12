import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { differenceInCalendarDays, format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Buildings, Trophy } from "@phosphor-icons/react";
import { getBets } from "@/api/routes/get-bets";
import { BottomSheet } from "@/components/apostas/BottomSheet";
import { CasaSheet } from "@/components/apostas/CasaSheet";
import { SportSheet } from "@/components/apostas/SportSheet";
import { PeriodCalendarSheet } from "@/components/apostas/PeriodCalendarSheet";
import { HouseStack, PeriodField, RowGroup, SelectRow, SheetButton, SheetClear, SheetSection } from "@/components/ui/sheet-parts";
import { formatInt, houseDisplayName } from "@/lib/format";
import type { DatePreset } from "@/hooks/dashboard/use-dashboard-filters";
import { presetRange } from "@/lib/dashboard-periods";

export interface DashboardFiltersDraft {
  preset: DatePreset;
  startDate: string;
  endDate: string;
  houseIds: number[];
  sportIds: number[];
}

// Padrão do "Limpar" e do contador: mesmo preset inicial do useDashboardFilters.
export const DEFAULT_DASHBOARD_PRESET: DatePreset = "currentMonth";

/** Filtros fora da tela: período personalizado, casa e esporte (os atalhos de período já estão à vista). */
export function countActiveDashboardFilters(f: Pick<DashboardFiltersDraft, "preset" | "houseIds" | "sportIds">) {
  return [f.preset === "custom", f.houseIds.length > 0, f.sportIds.length > 0].filter(Boolean).length;
}

/** "01 dez – 09 dez 2026". */
export function rangeLabel(start: string, end: string) {
  return `${format(parseISO(start), "dd MMM", { locale: ptBR })} – ${format(parseISO(end), "dd MMM yyyy", { locale: ptBR })}`;
}

/** Quantas apostas o recorte traz, pro botão dizer antes de aplicar. */
export function useBetTotal(params: { startDate: string; endDate: string; houseIds?: number[]; sportIds?: number[] }, enabled: boolean) {
  const { data } = useQuery({
    queryKey: ["bets", "total", params.startDate, params.endDate, params.houseIds?.join(","), params.sportIds?.join(",")],
    // Só os campos do filtro: a API recusa (400) qualquer chave a mais, como o `preset` do rascunho.
    queryFn: () =>
      getBets({ startDate: params.startDate, endDate: params.endDate, houseIds: params.houseIds, sportIds: params.sportIds, perPage: 1 }),
    enabled,
    staleTime: 60_000,
  });
  return data?.total;
}

interface DashboardFiltersSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: DashboardFiltersDraft;
  onApply: (next: DashboardFiltersDraft) => void;
  firstBetDate: string | null;
  houses: { id: number; name: string }[];
  sports: { id: number; name: string }[];
}

// Os atalhos de período já estão na tela; aqui fica só o personalizado, num
// campo que abre o mesmo calendário das Apostas. Casa e Esporte abrem as mesmas
// folhas de busca dos filtros de Apostas. Tudo edita um rascunho: nada busca
// de novo até "Ver resultado".
export function DashboardFiltersSheet({
  open,
  onOpenChange,
  value,
  onApply,
  firstBetDate,
  houses,
  sports,
}: DashboardFiltersSheetProps) {
  const [draft, setDraft] = useState<DashboardFiltersDraft>(value);
  const [casaOpen, setCasaOpen] = useState(false);
  const [sportOpen, setSportOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const total = useBetTotal(draft, open);

  useEffect(() => {
    if (open) setDraft(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const selectedHouses = draft.houseIds.map((id) => houses.find((h) => h.id === id)?.name).filter((n): n is string => !!n);
  const casaValue =
    selectedHouses.length === 0 ? "Todas" : selectedHouses.length === 1 ? houseDisplayName(selectedHouses[0]) : `${selectedHouses.length} casas`;
  const sportValue =
    draft.sportIds.length === 0
      ? "Todos"
      : draft.sportIds.length === 1
        ? (sports.find((s) => s.id === draft.sportIds[0])?.name ?? "1 esporte")
        : `${draft.sportIds.length} esportes`;

  const isCustom = draft.preset === "custom";
  const days = differenceInCalendarDays(parseISO(draft.endDate), parseISO(draft.startDate)) + 1;

  const handleClear = () => {
    const { from, to } = presetRange(value.preset === "custom" ? "currentMonth" : (value.preset as Exclude<DatePreset, "custom">), firstBetDate);
    setDraft({ preset: value.preset === "custom" ? DEFAULT_DASHBOARD_PRESET : value.preset, startDate: from, endDate: to, houseIds: [], sportIds: [] });
  };

  const handleApply = () => {
    onApply(draft);
    onOpenChange(false);
  };

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      hideClose
      title="Filtrar início"
      action={<SheetClear onClick={handleClear} disabled={countActiveDashboardFilters(draft) === 0} />}
      footer={
        <SheetButton onClick={handleApply}>
          {total == null ? "Ver resultado" : `Ver resultado de ${formatInt(total)} ${total === 1 ? "aposta" : "apostas"}`}
        </SheetButton>
      }
    >
      <div className="space-y-6 pb-4">
        <SheetSection label="Período">
          <PeriodField
            label={rangeLabel(draft.startDate, draft.endDate)}
            hint={isCustom ? `${days} ${days === 1 ? "dia" : "dias"} · toque para escolher outras datas` : "Datas fora dos atalhos da tela"}
            active={isCustom}
            onClick={() => setCalendarOpen(true)}
          />
        </SheetSection>

        <SheetSection label="Refinar">
          <RowGroup>
            <SelectRow
              icon={Buildings}
              label="Casa"
              preview={<HouseStack names={selectedHouses} />}
              value={casaValue}
              active={selectedHouses.length > 0}
              onClick={() => setCasaOpen(true)}
            />
            <SelectRow icon={Trophy} label="Esporte" value={sportValue} active={draft.sportIds.length > 0} onClick={() => setSportOpen(true)} />
          </RowGroup>
        </SheetSection>
      </div>

      <CasaSheet
        open={casaOpen}
        onOpenChange={setCasaOpen}
        houses={houses}
        houseIds={draft.houseIds}
        onChange={(houseIds) => setDraft((d) => ({ ...d, houseIds }))}
      />
      <SportSheet
        open={sportOpen}
        onOpenChange={setSportOpen}
        sports={sports}
        selected={draft.sportIds}
        onChange={(sportIds) => setDraft((d) => ({ ...d, sportIds }))}
      />
      <PeriodCalendarSheet
        open={calendarOpen}
        onOpenChange={setCalendarOpen}
        from={draft.startDate}
        to={draft.endDate}
        onApply={(startDate, endDate) => setDraft((d) => ({ ...d, preset: "custom", startDate, endDate }))}
      />
    </BottomSheet>
  );
}
