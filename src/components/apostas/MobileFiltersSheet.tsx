import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { differenceInCalendarDays, format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Buildings, CheckCircle, Trophy } from "@phosphor-icons/react";
import { getBets } from "@/api/routes/get-bets";
import { BottomSheet } from "./BottomSheet";
import { StatusSheet } from "./StatusSheet";
import { CasaSheet } from "./CasaSheet";
import { SportSheet } from "./SportSheet";
import { useSports } from "@/hooks/queries/use-sports";
import { PeriodCalendarSheet } from "./PeriodCalendarSheet";
import { STATUS_OPTIONS } from "@/lib/bet-status";
import { ORIGIN_OPTIONS } from "@/lib/bet-origin";
import { HouseStack, PeriodField, RowGroup, SelectRow, SheetButton, SheetChip, SheetChipRow, SheetClear, SheetSection } from "@/components/ui/sheet-parts";
import { formatInt, houseDisplayName } from "@/lib/format";
import { defaultPeriod, periodRangeFor, type ApostasFilterState, type PeriodPreset } from "@/types/apostas-filters";

const PERIOD_CHIPS: { value: Exclude<PeriodPreset, "custom">; label: string }[] = [
  { value: "mes", label: "Mês atual" },
  { value: "60d", label: "60 dias" },
  { value: "ano", label: "Ano" },
  { value: "tudo", label: "Tudo" },
];

interface MobileFiltersSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: ApostasFilterState;
  onApply: (next: ApostasFilterState) => void;
  houses: { id: number; name: string }[];
}

// Rascunho local: nada é aplicado no app real até tocar em "Aplicar" aqui.
// Status/Casa/Período personalizado editam esse mesmo rascunho por baixo —
// seus próprios botões "Aplicar" só fecham o sheet filho e voltam pra cá.
export function MobileFiltersSheet({ open, onOpenChange, value, onApply, houses }: MobileFiltersSheetProps) {
  const [draft, setDraft] = useState<ApostasFilterState>(value);
  const [statusOpen, setStatusOpen] = useState(false);
  const [casaOpen, setCasaOpen] = useState(false);
  const [sportOpen, setSportOpen] = useState(false);
  const sports = useSports();
  const [calendarOpen, setCalendarOpen] = useState(false);

  useEffect(() => {
    if (open) setDraft(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Mesma regra do contador no botao de filtros (use-apostas-filters): periodo
  // so conta quando sai do padrao dia 1 -> hoje. Antes o sheet dizia 2 e o
  // botao 1 com os mesmos filtros.
  const dflt = defaultPeriod();
  const periodChanged = draft.period.from !== dflt.from || draft.period.to !== dflt.to;
  const activeCount = [
    periodChanged,
    draft.status.length > 0,
    draft.houseIds.length > 0,
    draft.sportIds.length > 0,
    draft.origins.length > 0 || draft.unmatched,
  ].filter(Boolean).length;

  const selectedHouses = draft.houseIds.map((id) => houses.find((h) => h.id === id)?.name).filter((n): n is string => !!n);
  const casaValue =
    selectedHouses.length === 0 ? "Todas" : selectedHouses.length === 1 ? houseDisplayName(selectedHouses[0]) : `${selectedHouses.length} casas`;
  const sportValue =
    draft.sportIds.length === 0
      ? "Todos"
      : draft.sportIds.length === 1
        ? (sports.find((s) => s.id === draft.sportIds[0])?.name ?? "1 esporte")
        : `${draft.sportIds.length} esportes`;
  const statusChosen = STATUS_OPTIONS.filter((o) => draft.status.includes(o.value));
  const statusValue =
    statusChosen.length === 0 ? "Todos" : statusChosen.length === 1 ? statusChosen[0].label : `${statusChosen[0].label} +${statusChosen.length - 1}`;

  const days =
    draft.period.from && draft.period.to ? differenceInCalendarDays(parseISO(draft.period.to), parseISO(draft.period.from)) + 1 : null;
  const periodLabel =
    draft.period.from && draft.period.to
      ? `${format(parseISO(draft.period.from), "dd MMM", { locale: ptBR })} – ${format(parseISO(draft.period.to), "dd MMM yyyy", { locale: ptBR })}`
      : "Todo o histórico";

  // O botão diz quantas apostas sobram antes de aplicar.
  const { data: totalData } = useQuery({
    queryKey: ["bets", "total", JSON.stringify(draft)],
    queryFn: () =>
      getBets({
        startDate: draft.period.from || undefined,
        endDate: draft.period.to || undefined,
        resultIds: draft.status.map(Number),
        houseIds: draft.houseIds,
        sportIds: draft.sportIds,
        origins: draft.origins,
        unmatched: draft.unmatched,
        perPage: 1,
      }),
    enabled: open,
    staleTime: 60_000,
  });
  const total = totalData?.total;

  const handleClear = () =>
    setDraft({ period: defaultPeriod(), status: [], houseIds: [], sportIds: [], origins: [], unmatched: false });

  const origin = draft.unmatched ? "unmatched" : draft.origins.length === 1 ? draft.origins[0] : "all";
  const setOrigin = (value: string) =>
    setDraft((d) => ({
      ...d,
      origins: value === "all" || value === "unmatched" ? [] : [value],
      unmatched: value === "unmatched",
    }));

  const handleApply = () => {
    onApply(draft);
    onOpenChange(false);
  };

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      hideClose
      title="Filtrar apostas"
      action={<SheetClear onClick={handleClear} disabled={activeCount === 0} />}
      footer={
        <SheetButton onClick={handleApply}>
          {total == null ? "Ver apostas" : `Ver ${formatInt(total)} ${total === 1 ? "aposta" : "apostas"}`}
        </SheetButton>
      }
    >
      <div className="space-y-6 pb-4">
        <SheetSection label="Período">
          <SheetChipRow>
            {PERIOD_CHIPS.map((chip) => (
              <SheetChip
                key={chip.value}
                // O padrão (dia 1 até hoje) é o "Mês atual" que ainda não acabou.
                active={draft.period.preset === chip.value || (chip.value === "mes" && !periodChanged)}
                onClick={() => setDraft((d) => ({ ...d, period: { preset: chip.value, ...periodRangeFor(chip.value) } }))}
              >
                {chip.label}
              </SheetChip>
            ))}
          </SheetChipRow>
          <PeriodField
            label={periodLabel}
            hint={days ? `${days} ${days === 1 ? "dia" : "dias"} · toque para escolher outras datas` : "toque para escolher as datas"}
            active={draft.period.preset === "custom" && periodChanged}
            onClick={() => setCalendarOpen(true)}
          />
        </SheetSection>

        <SheetSection label="Refinar">
          <RowGroup>
            <SelectRow
              icon={CheckCircle}
              label="Status"
              preview={
                statusChosen.length > 0 && (
                  <span className="flex shrink-0 gap-1">
                    {statusChosen.slice(0, 3).map((o) => (
                      <span key={o.value} className="h-2.5 w-2.5 rounded-full" style={{ background: o.color }} />
                    ))}
                  </span>
                )
              }
              value={statusValue}
              active={statusChosen.length > 0}
              onClick={() => setStatusOpen(true)}
            />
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

        <SheetSection label="Origem">
          <SheetChipRow>
            {[{ value: "all", label: "Todas" }, ...ORIGIN_OPTIONS, { value: "unmatched", label: "Sem jogo" }].map((o) => (
              <SheetChip key={o.value} active={origin === o.value} onClick={() => setOrigin(o.value)}>
                {o.label}
              </SheetChip>
            ))}
          </SheetChipRow>
        </SheetSection>
      </div>

      <StatusSheet
        open={statusOpen}
        onOpenChange={setStatusOpen}
        selected={draft.status}
        onChange={(status) => setDraft((d) => ({ ...d, status }))}
      />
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
        from={draft.period.from}
        to={draft.period.to}
        onApply={(from, to) => setDraft((d) => ({ ...d, period: { preset: "custom", from, to } }))}
      />
    </BottomSheet>
  );
}
